import colors from 'colors';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { Server, Socket } from 'socket.io';
import { Secret } from 'jsonwebtoken';
import { logger } from '../shared/logger';
import config from '../config';
import { verifyToken } from '../utils/verifyToken';

const extractToken = (socket: Socket): string | null => {
     const rawToken =
          socket.handshake.auth?.token ||
          socket.handshake.auth?.accessToken ||
          socket.handshake.headers?.authorization ||
          (socket.handshake.query?.token as string | undefined);

     if (!rawToken || typeof rawToken !== 'string') {
          return null;
     }

     const trimmed = rawToken.trim();
     if (trimmed.startsWith('Bearer ') || trimmed.startsWith('bearer ')) {
          return trimmed.slice(7).trim();
     }
     return trimmed;
};

export const initSocketWithRedis = async (io: Server) => {
     const pubClient = createClient({
          url: config.redis.url || 'redis://localhost:6379',
          ...(config.redis.password ? { password: config.redis.password } : {}),
     });
     const subClient = pubClient.duplicate();
     pubClient.on('error', (err) => logger.error('Redis Pub Error: ' + err));
     subClient.on('error', (err) => logger.error('Redis Sub Error: ' + err));
     await Promise.all([pubClient.connect(), subClient.connect()]);
     io.adapter(createAdapter(pubClient, subClient));

     logger.info(colors.green('✅ Socket.IO Redis Adapter connected'));

     io.on('connection', (socket: Socket) => {
          logger.info(colors.blue(`A socket connected: ${socket.id}`));

          // 1. Authenticate connection via JWT token
          const token = extractToken(socket);
          let verifiedUser: any = null;

          if (token) {
               try {
                    verifiedUser = verifyToken(token, config.jwt.jwt_secret as Secret);
               } catch (err: any) {
                    logger.warn(colors.yellow(`⚠️ Socket ${socket.id} token verification failed: ${err.message}`));
               }
          }

          // 2. Only join user room if verified via JWT
          if (verifiedUser && verifiedUser.id) {
               const userId = verifiedUser.id;
               socket.join(`user:${userId}`);
               socket.data.user = verifiedUser;
               socket.data.userId = userId;
               logger.info(colors.cyan(`✅ Authenticated User ${userId} (${verifiedUser.role || 'USER'}) joined their room`));
          } else {
               const requestedUserId = socket.handshake.auth?.userId || socket.handshake.query?.userId;
               if (requestedUserId) {
                    logger.warn(
                         colors.red(
                              `🚫 Unauthorized room join blocked for userId ${requestedUserId} on socket ${socket.id}: Valid JWT token is required`,
                         ),
                    );
                    socket.emit('auth_error', { message: 'Authentication token required to join user room' });
               }
          }

          // 3. Dynamic authentication event (for clients authenticating after connection)
          socket.on('authenticate', (payload: { token?: string }) => {
               if (!payload?.token || typeof payload.token !== 'string') {
                    socket.emit('auth_error', { message: 'Token is required' });
                    return;
               }

               try {
                    const cleanToken = payload.token.replace(/^Bearer\s+/i, '').trim();
                    const user = verifyToken(cleanToken, config.jwt.jwt_secret as Secret);
                    if (user && user.id) {
                         socket.join(`user:${user.id}`);
                         socket.data.user = user;
                         socket.data.userId = user.id;
                         logger.info(colors.cyan(`✅ User ${user.id} authenticated via 'authenticate' event`));
                         socket.emit('authenticated', { success: true, userId: user.id });
                    }
               } catch (err: any) {
                    logger.warn(colors.yellow(`⚠️ Socket ${socket.id} dynamic authentication failed: ${err.message}`));
                    socket.emit('auth_error', { message: 'Invalid or expired token' });
               }
          });

          socket.on('disconnect', () => {
               logger.info(colors.red(`A socket disconnected: ${socket.id}`));
          });
     });
};

export const socketHelper = { socket: initSocketWithRedis };
