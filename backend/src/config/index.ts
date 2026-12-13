import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(process.cwd(), '.env') });

export default {
     ip_address: process.env.IP_ADDRESS,
     reset_pass_expire_time: process.env.RESET_TOKEN_EXPIRE_TIME,
     database_url: process.env.DATABASE_URL,
     frontend_url: process.env.FRONTEND_URL,
     backend_url: process.env.BACKEND_URL,
     node_env: process.env.NODE_ENV,
     port: process.env.PORT,
     stripe_secret_key: process.env.STRIPE_SECRET_KYE,
     bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS,
     socket_port: process.env.SOCKET_PORT,
     allowed_origins: process.env.ALLOWED_ORIGINS,
     upload_path: process.env.UPLOAD_PATH,
     jwt: {
          jwt_secret: process.env.JWT_SECRET,
          jwt_expire_in: process.env.JWT_EXPIRE_IN,
          jwt_refresh_secret: process.env.JWT_REFRESH_SECRET,
          jwt_refresh_expire_in: process.env.JWT_REFRESH_EXPIRE_IN,
     },
     bunnyCDN: {
          apiKey: process.env.BUNNY_CDN_API_KEY,
          storageZone: process.env.BUNNY_CDN_STORAGE_ZONE,
          hostname: process.env.BUNNY_CDN_STORAGE_HOST_NAME,
          region: process.env.BUNNY_CDN_STORAGE_ZONE_REGION,
          pullZoneUrl: process.env.BUNNY_PULL_ZONE_URL,
          bunny_token: process.env.BUNNY_TOKEN_AUTHENTICATION,
          stream_api_key: process.env.BUNNY_STREAM_API_KEY,
          stream_library_id: process.env.BUNNY_STREAM_LIBRARY_ID,
          stream_cdn_hostname: process.env.BUNNY_STREAM_CDN_HOSTNAME,
          token_auth_key: process.env.BUNNY_TOKEN_AUTH_KEY,
     },
     iap: {
          google_play_email: process.env.GOOGLE_PLAY_EMAIL,
          google_play_private_key: process.env.GOOGLE_PLAY_PRIVATE_KEY,
          android_package_name: process.env.ANDROID_PACKAGE_NAME, // com.yoga.users
          apple_shared_secret: process.env.APPLE_SHARED_SECRET_KEY,
          apple_package_name: process.env.APPLE_PACKAGE_NAME,
          // com.yoga.users.ios
     },
     redis: {
          password: process.env.REDIS_PASSWORD,
          url: process.env.REDIS_URL,
          host: process.env.REDIS_HOST,
          port: process.env.REDIS_PORT,
          db: process.env.REDIS_DB,
     },
     email: {
          email_header: process.env.EMAIL_HEADER_NAME,
          resend_api_key: process.env.RESEND_API_KEY,
          from: process.env.EMAIL_FROM,
     },
     firebase: {
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY,
     },
     express_session: process.env.EXPRESS_SESSION_SECRET_KEY,
     social: {
          google_client_id: process.env.GOOGLE_CLIENT_ID,
          facebook_client_id: process.env.FACEBOOK_CLIENT_ID,
          google_client_secret: process.env.GOOGLE_CLIENT_SECRET,
          facebook_client_secret: process.env.FACEBOOK_CLIENT_SECRET,
          callback_url: process.env.GOOGLE_CALLBACK_URL,
     },
     twilio: {
          accountSid: process.env.TWILIO_ACCOUNT_SID || '',
          authToken: process.env.TWILIO_AUTH_TOKEN || '',
          phoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
     },
     stripe: {
          stripe_secret_key: process.env.STRIPE_SECRET_KYE,
          paymentSuccess_url: process.env.FRONTEND_URL,
          stripe_webhook_secret: process.env.STRIPE_WEBHOOK_SECRET,
          stripe_webhook_url: process.env.STRIPE_WEBHOOK_URL,
          stripe_product_id: process.env.STRIPE_PRODUCT_ID,
     },
     cloudflare: {
          turnstile_secret_key: process.env.TURNSTILE_SECRET_KEY || '',
          disable_captcha: process.env.DISABLE_CAPTCHA === 'true',
     },
     super_admin: {
          email: process.env.SUPER_ADMIN_EMAIL,
          password: process.env.SUPER_ADMIN_PASSWORD,
     },
     meta: {
          meta_pixel_id: process.env.META_PIXEL_ID,
          meta_access_token: process.env.META_ACCESS_TOKEN,
          meta_test_event_code: process.env.META_TEST_EVENT_CODE,
     },
     listmonk: {
          url: process.env.LISTMONK_URL || '',
          username: process.env.LISTMONK_API_USER || '',
          token: process.env.LISTMONK_API_TOKEN || '',
     },
};
