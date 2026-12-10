import crypto from 'crypto';
import axios from 'axios';
import colors from 'colors';
import config from '../../config';
import { logger, errorLogger } from '../../shared/logger';
import { IMetaCustomData, IMetaEventPayload, IMetaUserData } from './metaCapi.interface';
import { metaCapiQueue } from '../bullMQ/bullQueueInstance';

/**
 * Normalizes and hashes data with SHA-256 for Meta Conversions API compliance
 */
const hashData = (value?: string | null): string | undefined => {
     if (!value || typeof value !== 'string') return undefined;
     const normalized = value.trim().toLowerCase();
     if (!normalized) return undefined;
     return crypto.createHash('sha256').update(normalized).digest('hex');
};

/**
 * Normalizes phone number (removes non-digits and hashes)
 */
const hashPhone = (phone?: string | null): string | undefined => {
     if (!phone || typeof phone !== 'string') return undefined;
     const normalized = phone.replace(/[^0-9]/g, '');
     if (!normalized) return undefined;
     return crypto.createHash('sha256').update(normalized).digest('hex');
};

/**
 * Extracts first and last name from a full name if individual names are not provided
 */
const splitFullName = (fullName?: string) => {
     if (!fullName) return { firstName: undefined, lastName: undefined };
     const parts = fullName.trim().split(/\s+/);
     const firstName = parts[0];
     const lastName = parts.length > 1 ? parts.slice(1).join(' ') : undefined;
     return { firstName, lastName };
};

/**
 * Direct HTTP execution for Meta Conversions API (CAPI)
 * Called by BullMQ worker or directly as fallback
 */
export const executeDirectMetaCapiEvent = async (payload: IMetaEventPayload): Promise<boolean> => {
     try {
          const pixelId = config.meta?.meta_pixel_id;
          const accessToken = config.meta?.meta_access_token;
          const testEventCode = config.meta?.meta_test_event_code;

          if (!pixelId || !accessToken) {
               logger.warn(colors.yellow('⚠️ Meta Conversions API (CAPI) credentials not found in environment (META_PIXEL_ID or META_ACCESS_TOKEN). Event skipped.'));
               return false;
          }

          const { firstName: derivedFirst, lastName: derivedLast } = splitFullName(payload.userData.name);
          const firstName = payload.userData.firstName || derivedFirst;
          const lastName = payload.userData.lastName || derivedLast;

          // Build User Data compliant with Meta CAPI specifications
          const userData: Record<string, any> = {};

          const hashedEmail = hashData(payload.userData.email);
          if (hashedEmail) userData.em = [hashedEmail];

          const hashedPhone = hashPhone(payload.userData.phone);
          if (hashedPhone) userData.ph = [hashedPhone];

          const hashedFn = hashData(firstName);
          if (hashedFn) userData.fn = [hashedFn];

          const hashedLn = hashData(lastName);
          if (hashedLn) userData.ln = [hashedLn];

          const hashedCountry = hashData(payload.userData.country);
          if (hashedCountry) userData.country = [hashedCountry];

          const hashedCity = hashData(payload.userData.city);
          if (hashedCity) userData.ct = [hashedCity];

          const hashedZip = hashData(payload.userData.zip);
          if (hashedZip) userData.zp = [hashedZip];

          const hashedExtId = hashData(payload.userData.externalId);
          if (hashedExtId) userData.external_id = [hashedExtId];

          // Unhashed client identifiers (raw values per Meta documentation)
          if (payload.userData.clientIpAddress) {
               userData.client_ip_address = payload.userData.clientIpAddress;
          }
          if (payload.userData.clientUserAgent) {
               userData.client_user_agent = payload.userData.clientUserAgent;
          }
          if (payload.userData.fbc) {
               userData.fbc = payload.userData.fbc;
          }
          if (payload.userData.fbp) {
               userData.fbp = payload.userData.fbp;
          }

          // Build Event Object
          const eventObject: Record<string, any> = {
               event_name: payload.eventName,
               event_time: payload.eventTime || Math.floor(Date.now() / 1000),
               action_source: payload.actionSource || 'website',
               user_data: userData,
          };

          if (payload.eventId) {
               eventObject.event_id = payload.eventId;
          }
          if (payload.eventSourceUrl) {
               eventObject.event_source_url = payload.eventSourceUrl;
          }
          if (payload.customData) {
               eventObject.custom_data = payload.customData;
          }

          // Request Body
          const requestBody: Record<string, any> = {
               data: [eventObject],
          };

          if (testEventCode) {
               requestBody.test_event_code = testEventCode;
          }

          const endpoint = `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${accessToken}`;

          const response = await axios.post(endpoint, requestBody, {
               headers: {
                    'Content-Type': 'application/json',
               },
               timeout: 10000,
          });

          if (response.data && response.data.events_received) {
               logger.info(colors.green(`✅ Meta CAPI event dispatched: ${payload.eventName} (Events received: ${response.data.events_received})`));
               return true;
          }

          return true;
     } catch (error: any) {
          const errMsg = error?.response?.data?.error?.message || error?.message || 'Unknown Meta CAPI error';
          errorLogger.error(colors.red(`❌ Meta CAPI event error [${payload.eventName}]:`), errMsg);
          throw error; // Let BullMQ retry if managed by worker
     }
};

/**
 * Core event dispatcher: Enqueues to BullMQ for resilient async processing with auto-retries.
 * Falls back to direct async execution if queue is unavailable.
 */
export const sendMetaEvent = async (payload: IMetaEventPayload): Promise<boolean> => {
     try {
          // Attempt to enqueue to BullMQ for zero-latency + automatic retries
          await metaCapiQueue.add('meta-event', payload as any, {
               attempts: 3,
               backoff: {
                    type: 'exponential',
                    delay: 2000,
               },
          });
          return true;
     } catch (queueError: any) {
          logger.warn(colors.yellow(`⚠️ BullMQ enqueue failed for Meta CAPI (${queueError?.message}), falling back to direct async execution.`));
          // Fallback to direct async execution so no events are lost even if Redis is down
          executeDirectMetaCapiEvent(payload).catch((err) => {
               errorLogger.error(colors.red(`❌ Meta CAPI direct fallback failed: ${err.message}`));
          });
          return true;
     }
};

/**
 * Convenience methods for common business events
 */
export const MetaCapiHelper = {
     sendEvent: sendMetaEvent,
     executeDirect: executeDirectMetaCapiEvent,

     /**
      * Track CompleteRegistration event
      */
     trackRegistration: async (userData: IMetaUserData, customData?: IMetaCustomData, options?: { eventId?: string; eventSourceUrl?: string }) => {
          return sendMetaEvent({
               eventName: 'CompleteRegistration',
               actionSource: 'website',
               userData,
               customData: {
                    status: 'success',
                    ...customData,
               },
               eventId: options?.eventId || (userData.externalId ? `reg_${userData.externalId}` : undefined),
               eventSourceUrl: options?.eventSourceUrl || config.frontend_url,
          });
     },

     /**
      * Track Subscribe event
      */
     trackSubscribe: async (userData: IMetaUserData, customData?: IMetaCustomData, options?: { eventId?: string; eventSourceUrl?: string }) => {
          return sendMetaEvent({
               eventName: 'Subscribe',
               actionSource: 'website',
               userData,
               customData: {
                    currency: customData?.currency || 'USD',
                    ...customData,
               },
               eventId: options?.eventId,
               eventSourceUrl: options?.eventSourceUrl || config.frontend_url,
          });
     },

     /**
      * Track Purchase event
      */
     trackPurchase: async (userData: IMetaUserData, customData?: IMetaCustomData, options?: { eventId?: string; eventSourceUrl?: string }) => {
          return sendMetaEvent({
               eventName: 'Purchase',
               actionSource: 'website',
               userData,
               customData: {
                    currency: customData?.currency || 'USD',
                    ...customData,
               },
               eventId: options?.eventId,
               eventSourceUrl: options?.eventSourceUrl || config.frontend_url,
          });
     },

     /**
      * Track InitiateCheckout event
      */
     trackInitiateCheckout: async (userData: IMetaUserData, customData?: IMetaCustomData, options?: { eventId?: string; eventSourceUrl?: string }) => {
          return sendMetaEvent({
               eventName: 'InitiateCheckout',
               actionSource: 'website',
               userData,
               customData: {
                    currency: customData?.currency || 'USD',
                    ...customData,
               },
               eventId: options?.eventId,
               eventSourceUrl: options?.eventSourceUrl || config.frontend_url,
          });
     },

     /**
      * Track Lead event
      */
     trackLead: async (userData: IMetaUserData, customData?: IMetaCustomData, options?: { eventId?: string; eventSourceUrl?: string }) => {
          return sendMetaEvent({
               eventName: 'Lead',
               actionSource: 'website',
               userData,
               customData,
               eventId: options?.eventId,
               eventSourceUrl: options?.eventSourceUrl || config.frontend_url,
          });
     },
};
