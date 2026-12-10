import { StatusCodes } from 'http-status-codes';
import Stripe from 'stripe';
import AppError from '../../../errors/AppError';
import { Subscription } from '../../../app/modules/subscription/subscription.model';
import { User } from '../../../app/modules/user/user.model';

export const handleSubscriptionDeleted = async (data: Stripe.Subscription) => {
     try {
          const subscriptionId = data.id;
          const customerId = data.customer as string;
          let userSubscription = await Subscription.findOne({
               subscriptionId,
          });

          if (!userSubscription) {
               userSubscription = await Subscription.findOne({
                    customerId,
                    provider: 'stripe',
               }).sort({ createdAt: -1 });
          }

          if (!userSubscription) return;

          const existingUser = await User.findById(userSubscription.userId);

          if (!existingUser) {
               throw new AppError(StatusCodes.NOT_FOUND, `User not found for subscription ${subscriptionId}`);
          }
          await Subscription.findByIdAndUpdate(userSubscription._id, {
               status: 'canceled',
               canceledAt: new Date(),
               currentPeriodEnd: null,
               currentPeriodStart: null,
               remaining: 0,
          });

          await User.findByIdAndUpdate(existingUser._id, {
               hasAccess: false,
               isSubscribed: false,
               isFreeTrial: false,
               trialExpireAt: null,
               packageName: null,
          });

          const io = (global as any).io;
          if (io) {
               io.emit(`triggerWebhook::${userSubscription.userId}`, {
                    event: 'SUBSCRIPTION_DELETED',
                    status: 'canceled',
               });
          }
     } catch (error) {
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, `Error handling subscription deletion: ${error instanceof Error ? error.message : error}`);
     }
};
