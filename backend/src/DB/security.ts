import express, { Application } from 'express';
import compression from 'compression';
import helmet from 'helmet';
import hpp from 'hpp';
import rateLimit from 'express-rate-limit';
import ExpressMongoSanitize from 'express-mongo-sanitize';
import { excludeFields } from '../app/builder/QueryBuilder';
import config from '../config';
import cors from 'cors';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { logger } from '../shared/logger';

let isSecurityInitialized = false;

// ==========================================
// SECURITY MIDDLEWARE SETUP
// ==========================================
export function setupSecurity(appInstance?: Application) {
     if (isSecurityInitialized) {
          logger.info('🔒 Security middleware already initialized');
          return;
     }

     let targetApp: Application | undefined = appInstance;
     if (!targetApp) {
          try {
               // Fallback if called without argument
               targetApp = require('../app').default;
          } catch {
               logger.warn('⚠️ setupSecurity could not resolve Express app instance');
               return;
          }
     }

     if (!targetApp) {
          logger.warn('⚠️ setupSecurity targetApp is undefined');
          return;
     }

     isSecurityInitialized = true;

     // 1. Compression Middleware
     targetApp.use(
          compression({
               filter: (req, res) => {
                    if (req.headers['x-no-compression']) {
                         return false;
                    }
                    return compression.filter(req, res);
               },
               level: 6, // Compression level (0-9)
               threshold: 1024, // Only compress responses > 1KB
          }),
     );

     // 2. Helmet - Security Headers
     targetApp.use(
          helmet({
               contentSecurityPolicy: {
                    directives: {
                         defaultSrc: ["'self'"],
                         scriptSrc: ["'self'", "'unsafe-inline'"],
                         styleSrc: ["'self'", "'unsafe-inline'"],
                         imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
                         fontSrc: ["'self'", 'data:', 'https:'],
                         objectSrc: ["'none'"],
                         mediaSrc: ["'self'", 'blob:', 'https:'],
                         frameSrc: ["'none'"],
                         connectSrc: ["'self'", 'https:', 'wss:', 'ws:'],
                         upgradeInsecureRequests: config.node_env === 'production' ? [] : null,
                    },
               },
               hsts: {
                    maxAge: 31536000, // 1 year
                    includeSubDomains: true,
                    preload: true,
               },
               frameguard: { action: 'deny' },
               noSniff: true,
               xssFilter: true,
               hidePoweredBy: true,
               referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
               crossOriginEmbedderPolicy: false, // Socket.IO compatibility
               crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow cross-origin resources
          }),
     );

     // 3. General API Rate Limiter
     targetApp.use(generalLimiter);

     // 4. Input Sanitization - Remove Null Bytes & Dangerous Characters
     targetApp.use((req, res, next) => {
          if (req.body) {
               const sensitiveFields = ['password', 'confirmPassword', 'newPassword', 'oldPassword', 'token', 'refreshToken', 'resetToken'];
               const sanitizeObject = (obj: any): any => {
                    for (const key in obj) {
                         if (typeof obj[key] === 'string') {
                              // Skip password/token fields to prevent altering credentials
                              if (sensitiveFields.includes(key)) {
                                   continue;
                              }

                              // Remove null bytes
                              obj[key] = obj[key].replace(/\0/g, '');

                              // Remove potential XSS vectors
                              obj[key] = obj[key]
                                   .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                                   .replace(/javascript:/gi, '');

                              // Limit string length to prevent DoS
                              if (obj[key].length > 100000) {
                                   obj[key] = obj[key].substring(0, 100000);
                              }
                         } else if (typeof obj[key] === 'object' && obj[key] !== null) {
                              sanitizeObject(obj[key]);
                         }
                    }
                    return obj;
               };
               req.body = sanitizeObject(req.body);
          }
          next();
     });

     // 5. MongoDB Injection Prevention
     targetApp.use(
          ExpressMongoSanitize({
               replaceWith: '_',
               onSanitize: ({ req, key }) => {
                    logger.warn(`⚠️ Sanitized MongoDB operator injection at key: ${key} from IP: ${req.ip}`);
               },
          }),
     );

     // 6. HTTP Parameter Pollution Prevention
     targetApp.use(
          hpp({
               whitelist: excludeFields(),
          }),
     );

     // 7. Additional Security Headers
     targetApp.use((req, res, next) => {
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('X-Frame-Options', 'DENY');
          res.setHeader('X-XSS-Protection', '1; mode=block');
          res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=()');
          res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
          res.setHeader('X-Download-Options', 'noopen');
          res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
          res.removeHeader('X-Powered-By');

          // Prevent clickjacking
          res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");

          next();
     });

     // 8. Request Timeout (Prevent Slowloris Attack, upload-safe)
     targetApp.use((req, res, next) => {
          const isUpload = req.is('multipart/form-data');
          const timeout = isUpload ? 10 * 60 * 1000 : (config.node_env === 'production' ? 30000 : 60000);

          const timeoutHandler = () => {
               if (!res.headersSent) {
                    logger.warn(`⏱️ Request timeout from IP: ${req.ip} - Path: ${req.path}`);
                    res.status(408).json({
                         success: false,
                         message: 'Request timeout - The request took too long to process',
                    });
               }
          };

          req.setTimeout(timeout, timeoutHandler);

          res.setTimeout(timeout, () => {
               logger.warn(`⏱️ Response timeout to IP: ${req.ip} - Path: ${req.path}`);
          });

          next();
     });

     // 9. Payload Size Limit (Upload-safe: skips multipart file uploads handled by Multer)
     const payloadSizeLimiter: express.RequestHandler = (req, res, next) => {
          if (req.is('multipart/form-data')) {
               return next();
          }

          const contentLength = parseInt(req.headers['content-length'] || '0', 10);
          const maxSize = 10 * 1024 * 1024; // 10MB for JSON / URL-encoded

          if (contentLength > maxSize) {
               logger.warn(`⚠️ Payload too large from IP: ${req.ip} - Size: ${contentLength} bytes`);
               res.status(413).json({
                    success: false,
                    message: 'Payload too large',
               });
               return;
          }

          next();
     };
     targetApp.use(payloadSizeLimiter);

     // 10. Suspicious Request Detection (Skips webhooks)
     const suspiciousRequestDetector: express.RequestHandler = (req, res, next) => {
          if (req.path.startsWith('/api/v1/stripe') || req.path.startsWith('/api/v1/webhooks')) {
               return next();
          }

          const suspiciousPatterns = [
               /\.\.\//g, // Path traversal
               /<script/gi, // XSS attempts
               /union.*select/gi, // SQL injection
               /exec\s*\(/gi, // Command injection
               /eval\s*\(/gi, // Code execution
          ];

          const queryString = JSON.stringify(req.query);
          const bodyString = req.body ? JSON.stringify(req.body) : '';

          for (const pattern of suspiciousPatterns) {
               if (pattern.test(queryString) || pattern.test(bodyString)) {
                    logger.error(`🚨 SECURITY ALERT: Suspicious request from IP: ${req.ip} - Path: ${req.path}`);
                    res.status(403).json({
                         success: false,
                         message: 'Forbidden - Suspicious request detected',
                    });
                    return;
               }
          }
          next();
     };
     targetApp.use(suspiciousRequestDetector);

     logger.info('✅ Security middleware initialized');
}

// ==========================================
// RATE LIMITERS
// ==========================================

// Authentication Rate Limiter (Brute Force Protection)
export const authLimiter = rateLimit({
     windowMs: 15 * 60 * 1000, // 15 minutes
     max: config.node_env === 'production' ? 20 : 100,
     message: {
          success: false,
          message: 'Too many authentication attempts. Please try again after 15 minutes.',
     },
     standardHeaders: true,
     legacyHeaders: false,
     skipSuccessfulRequests: true, // Don't count successful requests
     handler: (req, res) => {
          logger.warn(`🔒 Auth rate limit exceeded from IP: ${req.ip}`);
          res.status(429).json({
               success: false,
               message: 'Too many authentication attempts. Please try again later.',
          });
     },
});

// General API Rate Limiter
export const generalLimiter = rateLimit({
     windowMs: 15 * 60 * 1000, // 15 minutes
     max: config.node_env === 'production' ? 1000 : 5000,
     message: {
          success: false,
          message: 'Too many requests. Please try again later.',
     },
     standardHeaders: true,
     legacyHeaders: false,
     skip: (req) => {
          // Skip rate limiting for health check endpoints and webhooks
          return (
               req.path === '/health' ||
               req.path === '/' ||
               req.path === '/api/health' ||
               req.path.startsWith('/api/v1/stripe') ||
               req.path.startsWith('/api/v1/webhooks')
          );
     },
     handler: (req, res) => {
          logger.warn(`⚠️ Rate limit exceeded from IP: ${req.ip} - Path: ${req.path}`);
          res.status(429).json({
               success: false,
               message: 'Too many requests from this IP. Please try again later.',
          });
     },
});

// Strict Rate Limiter for Sensitive Operations
export const strictLimiter = rateLimit({
     windowMs: 60 * 60 * 1000, // 1 hour
     max: config.node_env === 'production' ? 3 : 50,
     message: {
          success: false,
          message: 'Too many attempts. Please try again after 1 hour.',
     },
     skipSuccessfulRequests: true,
     handler: (req, res) => {
          logger.error(`🚨 Strict rate limit exceeded from IP: ${req.ip} - Path: ${req.path}`);
          res.status(429).json({
               success: false,
               message: 'Too many attempts. Account temporarily locked.',
          });
     },
});

// ==========================================
// CORS CONFIGURATION
// ==========================================
const defaultAllowedOrigins = config.node_env === 'production' ? config.allowed_origins?.split(',') || [] : '*';

export const corsOptions: cors.CorsOptions = {
     origin: (origin, callback) => {
          // Development: Allow all origins
          if (config.node_env === 'development') {
               return callback(null, true);
          }

          // Production: Strict origin checking
          if (!origin) {
               // Allow requests with no origin (mobile apps, Postman, server-to-server)
               return callback(null, true);
          }

          const origins = defaultAllowedOrigins;
          if (origins === '*' || (Array.isArray(origins) && origins.includes(origin))) {
               callback(null, true);
          } else {
               logger.warn(`❌ Blocked CORS request from unauthorized origin: ${origin}`);
               callback(new Error('Not allowed by CORS'));
          }
     },
     credentials: true, // Allow cookies
     methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
     allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin', 'X-CSRF-Token', 'token', 'resettoken'],
     exposedHeaders: ['Content-Range', 'X-Content-Range', 'Set-Cookie'],
     maxAge: 86400, // 24 hours
     preflightContinue: false,
     optionsSuccessStatus: 204,
};

// ==========================================
// SESSION CONFIGURATION
// ==========================================
export const getSessionConfig = (): session.SessionOptions => {
     const sessionConfig: session.SessionOptions = {
          secret: config.express_session as string,
          resave: false,
          saveUninitialized: false,
          name: 'sid', // Custom session ID name (security through obscurity)
          proxy: config.node_env === 'production', // Trust proxy in production
          cookie: {
               secure: config.node_env === 'production', // HTTPS only in production
               httpOnly: true, // Prevent XSS attacks
               maxAge: 24 * 60 * 60 * 1000, // 24 hours
               sameSite: config.node_env === 'production' ? 'strict' : 'lax', // CSRF protection
               // domain: config.node_env === 'production' ? '.yourdomain.com' : undefined,
          },
          rolling: true, // Refresh session on each request
          unset: 'destroy', // Destroy session data when unset
     };

     // MongoDB session store for production (Persistent sessions)
     if (config.node_env === 'production' && config.database_url) {
          sessionConfig.store = MongoStore.create({
               mongoUrl: config.database_url,
               collectionName: 'sessions',
               ttl: 24 * 60 * 60, // 1 day
               autoRemove: 'native', // Auto-remove expired sessions
               touchAfter: 24 * 3600, // Update session every 24 hours
               crypto: {
                    secret: config.express_session as string,
               },
               stringify: false, // Better performance
          });

          logger.info('✅ MongoDB session store configured');
     }

     return sessionConfig;
};
