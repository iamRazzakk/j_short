import { Request, Response } from 'express';
import { google } from 'googleapis';
import { errorLogger, logger } from '../../shared/logger';
import { Subscription } from '../../app/modules/subscription/subscription.model';
import { User } from '../../app/modules/user/user.model';
import config from '../../config';
import { NotificationQueueHelper } from '../bullMQ/bullHelper';

// ==========================================
// GOOGLE WEBHOOK - Renew, Cancel, Refund
// ==========================================

const handleGoogleWebhook = async (req: Request, res: Response) => {
     try {
          const notification = req.body;
          const decodedData = Buffer.from(notification.message.data, 'base64').toString('utf-8');
          const data = JSON.parse(decodedData);

          // Test notification
          if (data.testNotification) {
               logger.info('🧪 Google Test Notification');
               return;
          }

          const subscriptionNotification = data.subscriptionNotification;
          if (!subscriptionNotification) {
               logger.error('Google webhook error: Invalid subscription notification');
               return;
          }

          const { notificationType, purchaseToken, subscriptionId } = subscriptionNotification;
          const packageName = data.packageName;

          logger.info('🤖 Google Webhook:', { type: notificationType });

          // Handle different events
          switch (notificationType) {
               case 2: // SUBSCRIPTION_RENEWED
                    await handleGoogleRenewal(packageName, subscriptionId, purchaseToken);
                    break;

               case 3: // SUBSCRIPTION_CANCELED
                    await handleGoogleCancel(purchaseToken);
                    break;

               case 13: // SUBSCRIPTION_EXPIRED
                    await handleGoogleExpired(purchaseToken);
                    break;

               case 12: // SUBSCRIPTION_REVOKED (Refund)
                    await handleGoogleRefund(purchaseToken);
                    break;

               case 6: // SUBSCRIPTION_IN_GRACE_PERIOD
                    await handleGoogleGracePeriod(purchaseToken);
                    break;

               case 5: // SUBSCRIPTION_ON_HOLD
                    await handleGoogleOnHold(purchaseToken);
                    break;

               case 1: // SUBSCRIPTION_RECOVERED
                    await handleGoogleRecovered(packageName, subscriptionId, purchaseToken);
                    break;

               case 7: // SUBSCRIPTION_RESTARTED
                    await handleGoogleRestarted(packageName, subscriptionId, purchaseToken);
                    break;

               case 10: // SUBSCRIPTION_PAUSED
                    await handleGooglePaused(purchaseToken);
                    break;

               case 8: // SUBSCRIPTION_PRICE_CHANGE_CONFIRMED
                    logger.info('💵 Google Price Change Confirmed:', { token: purchaseToken.substring(0, 20) + '...' });
                    break;

               default:
                    logger.info('⚠️ Unhandled Google event:', notificationType);
          }

          res.status(200).send('OK');
     } catch (error: any) {
          errorLogger.error('Google webhook error:', error.message);
          res.status(200).send('OK');
     }
};

// ==========================================
// Google Renewal
// ==========================================
const handleGoogleRenewal = async (packageName: string, subscriptionId: string, purchaseToken: string) => {
     try {
          logger.info('✅ Google Renewed:', {
               packageName,
               subscriptionId,
               token: purchaseToken.substring(0, 20) + '...',
          });

          const auth = new google.auth.GoogleAuth({
               credentials: {
                    client_email: config.iap.google_play_email as string,
                    private_key: config.iap.google_play_private_key?.replace(/\\n/g, '\n') as string,
               },
               scopes: ['https://www.googleapis.com/auth/androidpublisher'],
          });

          const authClient = await auth.getClient();
          const androidPublisher = google.androidpublisher('v3');

          const response = await androidPublisher.purchases.subscriptions.get({
               auth: authClient as any,
               packageName,
               subscriptionId,
               token: purchaseToken,
          });

          const expiryDate = new Date(parseInt(response.data.expiryTimeMillis || '0'));

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) {
               logger.error('❌ Subscription not found:', purchaseToken);
               return;
          }

          subscription.currentPeriodEnd = expiryDate.toISOString();
          subscription.status = 'active';
          subscription.cancelAtPeriodEnd = false;
          subscription.remaining = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          await subscription.save();

          await User.findByIdAndUpdate(subscription.userId, {
               isSubscribed: true,
               hasAccess: true,
               isFreeTrial: false,
          });

          // Notify user about renewal
          await NotificationQueueHelper.sendPaymentNotification(
               subscription.userId.toString(),
               `Your subscription has been successfully renewed. You have access until ${expiryDate.toDateString()}.`,
               subscription._id.toString(),
               '✅ Subscription Renewed',
          );

          logger.info('✅ Google subscription renewed:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google renewal:', error.message);
     }
};

// ==========================================
// Google Cancel
// ==========================================
const handleGoogleCancel = async (purchaseToken: string) => {
     try {
          logger.info('❌ Google Canceled:', { token: purchaseToken.substring(0, 20) + '...' });

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.cancelAtPeriodEnd = true;
          subscription.status = 'canceled';
          await subscription.save();

          // Notify user about cancellation
          await NotificationQueueHelper.sendNotification(
               subscription.userId.toString(),
               'Your subscription has been canceled. You will still have access until the end of your current billing period.',
               '❌ Subscription Canceled',
               'SYSTEM',
          );

          logger.info('❌ Google subscription canceled:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google cancel:', error.message);
     }
};

// ==========================================
// Google Expired
// ==========================================
const handleGoogleExpired = async (purchaseToken: string) => {
     try {
          logger.info('⏰ Google Expired:', { token: purchaseToken.substring(0, 20) + '...' });

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.status = 'expired';
          await subscription.save();

          await User.findByIdAndUpdate(subscription.userId, {
               isSubscribed: false,
               hasAccess: false,
               isFreeTrial: false,
          });
          // 🔌 Socket emit
          const io = (global as any).io;
          if (io) {
               io.to(`user:${subscription.userId}`).emit(`triggerWebhook::${subscription.userId}`, {
                    event: 'SUBSCRIPTION_EXPIRED',
                    status: 'expired',
               });
          }
          // Notify user about expiration
          await NotificationQueueHelper.sendNotification(
               subscription.userId.toString(),
               'Your subscription has expired. Please renew your subscription to continue enjoying premium access.',
               '⏰ Subscription Expired',
               'SYSTEM',
          );

          logger.info('⏰ Google subscription expired:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google expiration:', error.message);
     }
};

// ==========================================
// Google Refund
// ==========================================
const handleGoogleRefund = async (purchaseToken: string) => {
     try {
          logger.info('💰 Google Refund:', { token: purchaseToken.substring(0, 20) + '...' });

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.status = 'canceled';
          await subscription.save();

          await User.findByIdAndUpdate(subscription.userId, {
               isSubscribed: false,
               hasAccess: false,
               isFreeTrial: false,
          });
          // 🔌 Socket emit
          const io = (global as any).io;
          if (io) {
               io.to(`user:${subscription.userId}`).emit(`triggerWebhook::${subscription.userId}`, {
                    event: 'SUBSCRIPTION_REFUNDED',
                    status: 'cancel',
               });
          }
          // Notify user about refund
          await NotificationQueueHelper.sendPaymentNotification(
               subscription.userId.toString(),
               'Your subscription has been refunded and your access has been revoked. If you have questions, please contact support.',
               subscription._id.toString(),
               'Subscription Refunded',
          );

          logger.info('Google refund processed:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google refund:', error.message);
     }
};

// ==========================================
// Google Grace Period
// ==========================================
const handleGoogleGracePeriod = async (purchaseToken: string) => {
     try {
          logger.info('Google Grace Period:', { token: purchaseToken.substring(0, 20) + '...' });

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.status = 'past_due';
          await subscription.save();

          // Notify user — payment failed but still has access
          await NotificationQueueHelper.sendAlert(
               subscription.userId.toString(),
               'We could not process your subscription payment. You are in a grace period — please update your payment method to avoid losing access.',
          );

          logger.info('Google subscription in grace period:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google grace period:', error.message);
     }
};

// ==========================================
// Google On Hold (Payment completely failed)
// ==========================================
const handleGoogleOnHold = async (purchaseToken: string) => {
     try {
          logger.info('🔄 Google On Hold:', { token: purchaseToken.substring(0, 20) + '...' });

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.status = 'past_due';
          await subscription.save();

          await User.findByIdAndUpdate(subscription.userId, {
               isSubscribed: false,
               hasAccess: false,
          });
          // 🔌 Socket emit
          const io = (global as any).io;
          if (io) {
               io.to(`user:${subscription.userId}`).emit(`triggerWebhook::${subscription.userId}`, {
                    event: 'SUBSCRIPTION_ON_HOLD',
                    status: 'past_due',
               });
          }
          // Notify user — access removed due to payment failure
          await NotificationQueueHelper.sendAlert(
               subscription.userId.toString(),
               'Your subscription is on hold due to a payment failure. Your access has been suspended. Please update your payment method to restore access.',
          );

          logger.info('Google subscription on hold, access removed:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google on hold:', error.message);
     }
};

// ==========================================
// Google Recovered (Payment success after retry)
// ==========================================
const handleGoogleRecovered = async (packageName: string, subscriptionId: string, purchaseToken: string) => {
     try {
          logger.info('Google Recovered:', {
               packageName,
               subscriptionId,
               token: purchaseToken.substring(0, 20) + '...',
          });

          const auth = new google.auth.GoogleAuth({
               credentials: {
                    client_email: config.iap.google_play_email as string,
                    private_key: config.iap.google_play_private_key?.replace(/\\n/g, '\n') as string,
               },
               scopes: ['https://www.googleapis.com/auth/androidpublisher'],
          });

          const authClient = await auth.getClient();
          const androidPublisher = google.androidpublisher('v3');

          const response = await androidPublisher.purchases.subscriptions.get({
               auth: authClient as any,
               packageName,
               subscriptionId,
               token: purchaseToken,
          });

          const expiryDate = new Date(parseInt(response.data.expiryTimeMillis || '0'));

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.currentPeriodEnd = expiryDate.toISOString();
          subscription.status = 'active';
          subscription.remaining = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          await subscription.save();

          await User.findByIdAndUpdate(subscription.userId, {
               isSubscribed: true,
               hasAccess: true,
               isFreeTrial: false,
          });

          // Notify user — subscription recovered
          await NotificationQueueHelper.sendPaymentNotification(
               subscription.userId.toString(),
               `Great news! Your payment was successful and your subscription has been restored. Access is valid until ${expiryDate.toDateString()}.`,
               subscription._id.toString(),
               'Subscription Restored',
          );

          logger.info('Google subscription recovered:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google recovery:', error.message);
     }
};

// ==========================================
// Google Restarted (After pause or cancel restart)
// ==========================================
const handleGoogleRestarted = async (packageName: string, subscriptionId: string, purchaseToken: string) => {
     try {
          logger.info('Google Restarted:', {
               packageName,
               subscriptionId,
               token: purchaseToken.substring(0, 20) + '...',
          });

          const auth = new google.auth.GoogleAuth({
               credentials: {
                    client_email: config.iap.google_play_email as string,
                    private_key: config.iap.google_play_private_key?.replace(/\\n/g, '\n') as string,
               },
               scopes: ['https://www.googleapis.com/auth/androidpublisher'],
          });

          const authClient = await auth.getClient();
          const androidPublisher = google.androidpublisher('v3');

          const response = await androidPublisher.purchases.subscriptions.get({
               auth: authClient as any,
               packageName,
               subscriptionId,
               token: purchaseToken,
          });

          const expiryDate = new Date(parseInt(response.data.expiryTimeMillis || '0'));

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.currentPeriodEnd = expiryDate.toISOString();
          subscription.status = 'active';
          subscription.cancelAtPeriodEnd = false;
          subscription.remaining = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          await subscription.save();

          await User.findByIdAndUpdate(subscription.userId, {
               isSubscribed: true,
               hasAccess: true,
          });

          // Notify user — subscription restarted
          await NotificationQueueHelper.sendNotification(
               subscription.userId.toString(),
               `Your subscription has been restarted successfully. Enjoy premium access until ${expiryDate.toDateString()}.`,
               'Subscription Restarted',
               'SYSTEM',
          );

          logger.info('Google subscription restarted:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google restart:', error.message);
     }
};

// ==========================================
// Google Paused
// ==========================================
const handleGooglePaused = async (purchaseToken: string) => {
     try {
          logger.info(' Google Paused:', { token: purchaseToken.substring(0, 20) + '...' });

          const subscription = await Subscription.findOne({
               iapReceipt: purchaseToken,
               provider: 'google',
          });

          if (!subscription) return;

          subscription.status = 'canceled';
          await subscription.save();

          // Notify user — subscription paused
          await NotificationQueueHelper.sendNotification(
               subscription.userId.toString(),
               'Your subscription has been paused. You can resume it at any time from your account settings.',
               'Subscription Paused',
               'SYSTEM',
          );

          logger.info('Google subscription paused:', subscription._id);
     } catch (error: any) {
          errorLogger.error('Error handling Google pause:', error.message);
     }
};

export default handleGoogleWebhook;
