import { google } from 'googleapis';
import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import config from '../../../config';
import { errorLogger, logger } from '../../../shared/logger';
import { Subscription } from './subscription.model';

const getGoogleAuthClient = async () => {
     if (!config.iap.google_play_email || !config.iap.google_play_private_key) {
          return null;
     }
     try {
          const auth = new google.auth.GoogleAuth({
               credentials: {
                    client_email: config.iap.google_play_email as string,
                    private_key: config.iap.google_play_private_key?.replace(/\\n/g, '\n') as string,
               },
               scopes: ['https://www.googleapis.com/auth/androidpublisher'],
          });
          return await auth.getClient();
     } catch (error: any) {
          errorLogger.error('Google Auth Client Error:', error.message);
          return null;
     }
};

const cancelGoogleSubscription = async (userId: string) => {
     console.log('userId', userId);
     const activeSubscription = await Subscription.findOne({
          userId,
          provider: 'google',
          status: { $in: ['active', 'trialing'] },
     }).select('+iapReceipt');

     if (!activeSubscription) {
          throw new AppError(StatusCodes.NOT_FOUND, 'No active Google Play subscription found');
     }

     if (activeSubscription.cancelAtPeriodEnd) {
          return {
               success: true,
               provider: 'GOOGLE',
               action: 'ALREADY_CANCELLED',
               message: 'Subscription renewal is already cancelled.',
          };
     }

     const purchaseToken = activeSubscription.iapReceipt;
     const productId = activeSubscription.iapProductId || activeSubscription.subscriptionId;
     const packageName = activeSubscription.packageName;

     const managementUrl = `https://play.google.com/store/account/subscriptions?sku=${encodeURIComponent(productId || '')}&package=${encodeURIComponent(packageName || '')}`;

     if (!purchaseToken || !productId || !packageName) {
          logger.warn('Google subscription missing purchaseToken, productId, or packageName. Returning management URL fallback.');
          return {
               success: true,
               provider: 'GOOGLE',
               action: 'OPEN_SUBSCRIPTION_MANAGEMENT',
               url: managementUrl,
               message: 'Please manage your Google Play subscription in Google Play settings.',
          };
     }

     const authClient = await getGoogleAuthClient();
     if (!authClient) {
          logger.warn('Google Play Service Account credentials not configured. Returning management URL fallback.');
          return {
               success: true,
               provider: 'GOOGLE',
               action: 'OPEN_SUBSCRIPTION_MANAGEMENT',
               url: managementUrl,
               message: 'Please manage your Google Play subscription in Google Play settings.',
          };
     }

     try {
          const androidPublisher = google.androidpublisher('v3');
          await androidPublisher.purchases.subscriptions.cancel({
               auth: authClient as any,
               packageName,
               subscriptionId: productId,
               token: purchaseToken,
          });

          activeSubscription.cancelAtPeriodEnd = true;
          await activeSubscription.save();

          return {
               success: true,
               provider: 'GOOGLE',
               action: 'CANCELLED',
               message: 'Subscription renewal cancelled successfully.',
          };
     } catch (error: any) {
          errorLogger.error('Google Play subscription cancel API error:', error.message || error);

          // If already cancelled or expired on Google's end
          if (error.message && (error.message.includes('SUBSCRIPTION_CANCELED') || error.status === 400 || error.code === 400)) {
               activeSubscription.cancelAtPeriodEnd = true;
               await activeSubscription.save();

               return {
                    success: true,
                    provider: 'GOOGLE',
                    action: 'CANCELLED',
                    message: 'Subscription renewal cancelled successfully.',
               };
          }

          // Fallback to open subscription management URL if API call fails
          return {
               success: true,
               provider: 'GOOGLE',
               action: 'OPEN_SUBSCRIPTION_MANAGEMENT',
               url: managementUrl,
               message: 'Please manage your Google Play subscription in Google Play settings.',
          };
     }
};

export const GoogleSubscriptionService = {
     cancelGoogleSubscription,
};
