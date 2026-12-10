import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import mongoose from 'mongoose';
import { redisConnection } from './DB/bullMQ';

import router from './routes';
import { Morgan } from './shared/morgen';
import globalErrorHandler from './globalErrorHandler/globalErrorHandler';
import { notFound } from './app/middleware/notFound';
import { welcome } from './utils/welcome';
import handleStripeWebhook from './helpers/stripe/handleStripeWebhook';
import setupTrialManagement from './utils/cornJobs';
import config from './config';
import getUploadDirectory from './utils/getUploadDirectory';
import handleAppleWebhook from './helpers/iasWebHook/appleWebhook';
import handleGoogleWebhook from './helpers/iasWebHook/googleWebhook';
import { setupSecurity } from './DB/security';

const app: Application = express();

/* =====================================================
   STRIPE WEBHOOK (MUST BE FIRST)
===================================================== */
app.post('/api/v1/stripe/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);
/* =====================================================
   Apple webhook (MUST BE FIRST)
===================================================== */
app.post('/api/v1/webhooks/apple', express.json(), handleAppleWebhook);
/* =====================================================
   Google webhook (MUST BE FIRST)
===================================================== */
app.post('/api/v1/webhooks/google', express.json(), handleGoogleWebhook);

/* =====================================================
   VIEW ENGINE
===================================================== */
app.set('view engine', 'ejs');
app.set('views', path.join(process.cwd(), 'src', 'views'));

/* =====================================================
   LOGGING
===================================================== */
app.use(Morgan.successHandler);
app.use(Morgan.errorHandler);

/* =====================================================
   CORS (ONLY FOR LOCAL / DEV)
===================================================== */
export const allowedOrigins = config.node_env === 'production' ? config.allowed_origins?.split(',') || [] : '*';
// app.use(cors(corsOptions));
app.use(
     cors({
          origin: allowedOrigins,
          credentials: true,
     }),
);

/* =====================================================
   BODY PARSERS
===================================================== */
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

/* =====================================================
   SECURITY MIDDLEWARES (Helmet, MongoSanitize, HPP, RateLimit)
===================================================== */
setupSecurity(app);

/* =====================================================
   STATIC FILES
===================================================== */
const baseUploadDir = getUploadDirectory();
app.use(express.static(baseUploadDir));

/* =====================================================
   ROUTES
===================================================== */
app.use('/api/v1', router);

/* =====================================================
   HEALTH + ROOT
===================================================== */
app.get('/', async (_req: Request, res: Response) => {
     const html = await welcome();
     res.send(html);
});

app.get('/health', async (_req: Request, res: Response) => {
     const isDbConnected = mongoose.connection.readyState === 1;
     let isRedisConnected = false;
     try {
          const pong = await redisConnection.ping();
          isRedisConnected = pong === 'PONG';
     } catch {
          isRedisConnected = false;
     }

     const isHealthy = isDbConnected && isRedisConnected;
     const statusCode = isHealthy ? 200 : 503;

     res.status(statusCode).json({
          status: isHealthy ? 'OK' : 'DEGRADED',
          services: {
               database: isDbConnected ? 'connected' : 'disconnected',
               redis: isRedisConnected ? 'connected' : 'disconnected',
          },
          uptime: process.uptime(),
          timestamp: new Date().toISOString(),
     });
});

/* =====================================================
   GLOBAL ERROR HANDLER
===================================================== */
app.use(globalErrorHandler);

/* =====================================================
   404 HANDLER
===================================================== */
app.use(notFound);

/* =====================================================
   CRON JOBS
===================================================== */
setupTrialManagement();

export default app;
