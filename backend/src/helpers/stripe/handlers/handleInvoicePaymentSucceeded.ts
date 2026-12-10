import Stripe from 'stripe';
import colors from 'colors';
import { logger, errorLogger } from '../../../shared/logger';
import { UserService } from '../../../app/modules/user/user.service';
import { MetaCapiHelper } from '../../metaCapi/metaCapi.helper';
import { User } from '../../../app/modules/user/user.model';

export const handleInvoicePaymentSucceeded = async (invoice: Stripe.Invoice) => {
     try {
          logger.info(colors.blue(`Processing invoice.payment_succeeded for invoice: ${invoice.id}, amount_paid: ${invoice.amount_paid}`));

          // 1. Ensure there is actual revenue collected (amount_paid > 0)
          if (invoice.amount_paid > 0 && invoice.customer) {
               const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer.id;

               // 2. Fetch the corresponding user from database via invoice.customer (Stripe Customer ID)
               const user = await UserService.findUserByStripeCustomerId(customerId);

               if (user) {
                    const amountInDollars = invoice.amount_paid / 100; // Convert cents to dollars (e.g., 1499 cents = 14.99)
                    const currency = invoice.currency ? invoice.currency.toUpperCase() : 'USD';
                    const eventSourceUrl = 'https://yogawithjen.life';

                    // 3. Dispatch the Purchase event to the BullMQ server queue
                    await MetaCapiHelper.trackPurchase(
                         {
                              email: user.email,
                              name: user.name,
                              externalId: user._id.toString(),
                              phone: user.phone || undefined,
                              fbc: user.fbc || undefined,
                              fbp: user.fbp || undefined,
                              clientIpAddress: user.clientIp || undefined,
                              clientUserAgent: user.clientUserAgent || undefined,
                         },
                         {
                              value: amountInDollars,
                              currency: currency,
                              content_name: user.packageName || invoice.lines?.data?.[0]?.description || 'Subscription',
                         },
                         {
                              eventId: `pur_${invoice.id}`, // Use the unique Stripe Invoice ID as the deduplication token
                              eventSourceUrl: eventSourceUrl,
                         },
                    ).catch((err) => {
                         console.error('❌ Failed to queue Meta CAPI Purchase event:', err);
                    });

                    // Ensure user's access is active and free trial status is concluded upon successful payment
                    await User.findByIdAndUpdate(user._id, {
                         isSubscribed: true,
                         hasAccess: true,
                         isFreeTrial: false,
                         trialExpireAt: null,
                    });

                    logger.info(
                         colors.green(`✅ Successfully processed paid invoice ${invoice.id} for user ${user.email}. Meta CAPI Purchase event queued with amount $${amountInDollars} ${currency}.`),
                    );
               } else {
                    logger.warn(colors.yellow(`⚠️ User not found for Stripe customer ID: ${customerId} on invoice: ${invoice.id}`));
               }
          } else {
               logger.info(colors.cyan(`ℹ️ Skipping Meta CAPI Purchase event: invoice amount_paid is $0 (trial initialization or zero-cost invoice) for invoice: ${invoice.id}`));
          }
     } catch (error: any) {
          errorLogger.error(colors.red(`❌ Error in handleInvoicePaymentSucceeded:`), error?.message || error);
     }
};
