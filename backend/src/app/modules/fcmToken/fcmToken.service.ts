import colors from 'colors';
import mongoose from 'mongoose';
import { logger } from '../../../shared/logger';
import { ITokenData } from './fcmToken.interface';
import { DeviceToken } from './fcmToken.model';

const saveDeviceToken = async (userId: string | mongoose.Types.ObjectId, payload: ITokenData, retries = 2) => {
     try {
          await DeviceToken.deleteMany({ fcmToken: payload.fcmToken });
          await DeviceToken.deleteMany({ userId, deviceId: payload.deviceId });

          // Now create a new token
          const result = await DeviceToken.create({
               userId,
               fcmToken: payload.fcmToken,
               deviceId: payload.deviceId,
               deviceType: payload.deviceType,
          });

          logger.info(colors.green(`✅ Device token saved. User: ${userId}, Device: ${payload.deviceId}`));

          return result;
     } catch (error: any) {
          // If it's a duplicate key error and we have retries left, try again
          if (error.code === 11000 && retries > 0) {
               logger.warn(colors.yellow(`⚠️ Duplicate key error, retrying (${retries} attempts left)...`));
               return await saveDeviceToken(userId, payload, retries - 1);
          }

          logger.error(colors.red('❌ Error saving device token:'), error);
          throw error;
     }
};
const deleteDeviceToken = async (userId: string | mongoose.Types.ObjectId, payload: ITokenData) => {
     try {
          const result = await DeviceToken.deleteMany({
               userId,
               deviceId: payload.deviceId,
               deviceType: payload.deviceType,
          });
          logger.info(colors.green(`✅ Device token deleted. User: ${userId}, Device: ${payload.deviceId}`));
          return result;
     } catch (error: any) {
          logger.error(colors.red('❌ Error deleting device token:'), error);
          throw error;
     }
};

export const FcmTokenService = {
     saveDeviceToken,
     deleteDeviceToken,
};
