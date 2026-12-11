import IORedis from 'ioredis';
import colors from 'colors';
import { logger, errorLogger } from '../shared/logger';
import config from '../config';

// Redis connection for BullMQ
export const redisConnection = new IORedis(config.redis.url || 'redis://127.0.0.1:6380', {
     ...(config.redis.password ? { password: config.redis.password } : {}),
     maxRetriesPerRequest: null,
     enableReadyCheck: false,
     retryStrategy: (times: number) => {
          const delay = Math.min(times * 100, 3000);
          return delay;
     },
});

redisConnection.on('connect', () => {
     logger.info(colors.green('✅ Redis connected successfully'));
});

redisConnection.on('error', (err) => {
     errorLogger.error(colors.red('Redis connection error:'), err);
});

redisConnection.on('ready', () => {
     logger.info(colors.bgYellow('Redis is ready'));
});
