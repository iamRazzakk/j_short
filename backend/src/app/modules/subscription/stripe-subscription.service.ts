import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import stripe from '../../../config/stripe';
import { Subscription } from './subscription.model';
import { User } from '../user/user.model';

const cancelStripeSubscription = async (userId: string) => {
     const activeSubscription = await Subscription.findOne({
          userId,
          provider: 'stripe',
          status: { $in: ['active', 'trialing'] },
     });

     if (!activeSubscription) {
          throw new AppError(StatusCodes.NOT_FOUND, 'No active Stripe subscription found');
     }

     if (!activeSubscription.subscriptionId) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Missing Stripe subscription ID');
     }

     const user = await User.findById(userId);

     // Determine if subscription is in free trial period
     const isTrial = activeSubscription.status === 'trialing' || Boolean(user?.isFreeTrial) || Boolean(activeSubscription.trialEnd && new Date(activeSubscription.trialEnd) > new Date());

     try {
          if (isTrial) {
               // 1. FREE TRIAL CANCELLATION:
               // Immediate account cancellation - revoke access right away, no finishing term.
               try {
                    await stripe.subscriptions.cancel(activeSubscription.subscriptionId);
               } catch (stripeErr: any) {
                    // Ignore error if subscription is already cancelled in Stripe
               }

               activeSubscription.status = 'canceled';
               activeSubscription.cancelAtPeriodEnd = false;
               activeSubscription.remaining = 0;
               await activeSubscription.save();

               if (user) {
                    await User.findByIdAndUpdate(userId, {
                         hasAccess: false,
                         isSubscribed: false,
                         isFreeTrial: false,
                         trialExpireAt: null,
                         packageName: null,
                    });
               }

               return {
                    success: true,
                    provider: 'STRIPE',
                    action: 'IMMEDIATE_TRIAL_CANCELLED',
                    message: 'Free trial subscription cancelled immediately. Account access has been revoked.',
               };
          } else {
               // 2. ACTIVE PAID SUBSCRIPTION CANCELLATION:
               // Only once the free trial has expired and they are active, they are allowed to finish their term.
               if (activeSubscription.cancelAtPeriodEnd) {
                    return {
                         success: true,
                         provider: 'STRIPE',
                         action: 'ALREADY_CANCELLED',
                         message: 'Subscription is already scheduled for cancellation at the end of the billing period.',
                    };
               }

               await stripe.subscriptions.update(activeSubscription.subscriptionId, {
                    cancel_at_period_end: true,
               });

               activeSubscription.cancelAtPeriodEnd = true;
               await activeSubscription.save();

               return {
                    success: true,
                    provider: 'STRIPE',
                    action: 'CANCELLED_AT_PERIOD_END',
                    message: 'Subscription cancelled. You will continue to have access until the end of your current billing period.',
               };
          }
     } catch (error: any) {
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, `Failed to cancel Stripe subscription: ${error.message || error}`);
     }
};

export const StripeSubscriptionService = {
     cancelStripeSubscription,
};
