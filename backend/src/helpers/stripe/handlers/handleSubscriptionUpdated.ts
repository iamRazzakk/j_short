import { StatusCodes } from 'http-status-codes';
import Stripe from 'stripe';
import stripe from '../../../config/stripe';
import AppError from '../../../errors/AppError';
import { User } from '../../../app/modules/user/user.model';
import { Package } from '../../../app/modules/package/package.model';
import { Subscription } from '../../../app/modules/subscription/subscription.model';

export const handleSubscriptionUpdated = async (data: Stripe.Subscription) => {
     try {
          const subscription = await stripe.subscriptions.retrieve(data.id);
          const subscriptionId = subscription.id;

          const customer = (await stripe.customers.retrieve(subscription.customer as string)) as Stripe.Customer;

          if (!customer?.email) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'No email found for the customer!');
          }

          const existingUser = await User.findOne({ email: customer.email });
          if (!existingUser) {
               throw new AppError(StatusCodes.NOT_FOUND, 'User not found');
          }

          const priceId = subscription.items.data[0]?.price?.id;

          const pricingPlan = await Package.findOne({ priceId });
          if (!pricingPlan) {
               throw new AppError(StatusCodes.NOT_FOUND, 'Pricing plan not found');
          }

          const invoice = await stripe.invoices.retrieve(subscription.latest_invoice as string);

          const trxId = invoice?.payment_intent as string;
          const amountPaid = invoice?.total / 100;
          const remaining = subscription.items.data[0]?.quantity || 0;

          const existingSubscription = await Subscription.findOne({
               subscriptionId,
          });

          const baseUpdate = {
               price: amountPaid,
               trxId,
               currentPeriodStart: new Date(subscription.current_period_start * 1000),
               currentPeriodEnd: new Date(subscription.current_period_end * 1000),
               remaining,
               status: subscription.status as any,
               cancelAtPeriodEnd: subscription.cancel_at_period_end || false,
               trialStart: subscription.trial_start ? new Date(subscription.trial_start * 1000) : null,
               trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
          };

          if (existingSubscription) {
               await Subscription.findByIdAndUpdate(existingSubscription._id, baseUpdate);
          } else {
               await Subscription.create({
                    userId: existingUser._id,
                    customerId: customer.id,
                    package: pricingPlan._id,
                    subscriptionId,
                    name: pricingPlan.title,
                    price: amountPaid,
                    trxId,
                    remaining,
                    status: subscription.status,
                    cancelAtPeriodEnd: subscription.cancel_at_period_end || false,
                    currentPeriodStart: new Date(subscription.current_period_start * 1000),
                    currentPeriodEnd: new Date(subscription.current_period_end * 1000),
                    trialStart: subscription.trial_start ? new Date(subscription.trial_start * 1000) : null,
                    trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
               });
          }

          // 1. If subscription is already canceled in Stripe
          if (subscription.status === 'canceled') {
               await User.findByIdAndUpdate(existingUser._id, {
                    hasAccess: false,
                    isSubscribed: false,
                    isFreeTrial: false,
                    trialExpireAt: null,
                    packageName: null,
               });
               return;
          }

          // 2. Check if subscription is in free trial period
          const isTrial = subscription.status === 'trialing' || Boolean(existingUser.isFreeTrial) || Boolean(subscription.trial_end && subscription.trial_end * 1000 > Date.now());

          // 3. If cancellation was initiated during free trial, revoke access immediately
          if (subscription.cancel_at_period_end && isTrial) {
               try {
                    await stripe.subscriptions.cancel(subscription.id);
               } catch (err) {
                    // Ignore if already canceled
               }

               await Subscription.findOneAndUpdate(
                    { subscriptionId },
                    {
                         status: 'canceled',
                         cancelAtPeriodEnd: false,
                         remaining: 0,
                    },
               );

               await User.findByIdAndUpdate(existingUser._id, {
                    hasAccess: false,
                    isSubscribed: false,
                    isFreeTrial: false,
                    trialExpireAt: null,
                    packageName: null,
               });
               return;
          }

          // 4. Regular subscription status update (active or uncancelled trialing)
          const userUpdateData: any = {
               isSubscribed: true,
               hasAccess: true,
               packageName: pricingPlan.title,
          };

          if (subscription.status === 'trialing' && subscription.trial_end) {
               const hasUsedTrialBefore = await Subscription.findOne({
                    userId: existingUser._id,
                    subscriptionId: { $ne: subscriptionId },
               });

               if (!hasUsedTrialBefore) {
                    userUpdateData.isFreeTrial = true;
                    userUpdateData.trialExpireAt = new Date(subscription.trial_end * 1000);
               } else {
                    userUpdateData.isFreeTrial = false;
                    userUpdateData.trialExpireAt = null;
               }
          } else {
               userUpdateData.isFreeTrial = false;
               userUpdateData.trialExpireAt = null;
          }

          await User.findByIdAndUpdate(existingUser._id, userUpdateData);
     } catch (error) {
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Subscription update failed');
     }
};
