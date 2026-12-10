import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import { Subscription } from './subscription.model';

const APPLE_MANAGEMENT_URL = 'https://apps.apple.com/account/subscriptions';

const cancelAppleSubscription = async (userId: string) => {
     const activeSubscription = await Subscription.findOne({
          userId,
          provider: 'apple',
          status: { $in: ['active', 'trialing'] },
     });

     if (!activeSubscription) {
          throw new AppError(StatusCodes.NOT_FOUND, 'No active Apple App Store subscription found');
     }

     if (activeSubscription.cancelAtPeriodEnd) {
          return {
               success: true,
               provider: 'APPLE',
               action: 'ALREADY_CANCELLED',
               url: APPLE_MANAGEMENT_URL,
               message: 'Subscription is already set to cancel in Apple ID settings.',
          };
     }

     return {
          success: true,
          provider: 'APPLE',
          action: 'OPEN_SUBSCRIPTION_MANAGEMENT',
          url: APPLE_MANAGEMENT_URL,
          message: 'Please manage your Apple subscription from Apple subscription settings.',
     };
};

export const AppleSubscriptionService = {
     cancelAppleSubscription,
};
