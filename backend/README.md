# Yoga With Jen - Backend API Service

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![BullMQ](https://img.shields.io/badge/BullMQ-FF4500?style=for-the-badge)](https://bullmq.io/)
[![Socket.IO](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![Stripe](https://img.shields.io/badge/Stripe-626CD9?style=for-the-badge&logo=stripe&logoColor=white)](https://stripe.com/)

A production-grade, highly scalable, and modular backend API service engineered for the **Yoga With Jen** multi-platform ecosystem (Web, iOS, and Android).

This platform manages user authentication, tri-platform subscription billing (Stripe, Apple In-App Purchases, Google Play Billing), video library streaming via BunnyCDN, community feeds, real-time
messaging, scheduled push notifications, background task queues, and Meta Conversions API (CAPI) marketing attribution.

---

## 📱 Live Application Links

-    **Web Platform (Subscriptions):** [https://app.yogawithjen.life/subscription](https://app.yogawithjen.life/subscription)
-    **iOS Mobile App (App Store):** [Yoga With Jen on iOS](https://apps.apple.com/us/app/yoga-with-jen/id6747931843)
-    **Android Mobile App (Google Play):** [Yoga With Jen on Android](https://play.google.com/store/apps/details?id=com.yoga.users&hl=en)
-    **Admin Dashboard:** [https://dashboard.yogawithjen.life](https://dashboard.yogawithjen.life)
-    **API Server:** [https://api.yogawithjen.life](https://api.yogawithjen.life)

---

## 🏗️ System Architecture & Highlights

```
                ┌─────────────────────────────────────────────────────────┐
                │             CLIENTS (Web / iOS / Android)               │
                └────────────┬─────────────────────────────┬──────────────┘
                             │                             │
                      HTTPS / REST                  WebSocket (WSS)
                             │                             │
                             ▼                             ▼
                ┌─────────────────────────────────────────────────────────┐
                │                 Nginx Reverse Proxy + SSL               │
                └──────────────────────────┬──────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        Node.js / Express.js Application Server                         │
│                                (Clustered via PM2)                                     │
│                                                                                        │
│   ┌─────────────────────┐  ┌──────────────────────┐  ┌─────────────────────────────┐   │
│   │  Route Middleware   │  │   Business Services  │  │   Background Event System   │   │
│   │  • Helmet Security  │  │   • Auth & Security  │  │   • BullMQ Queue Producers  │   │
│   │  • Rate Limiting    │  │   • Tri-Subscriptions│  │   • Socket.IO Redis Adapter │   │
│   │  • Zod Validation   │  │   • Video & Streaming│  │   • Cron Automation         │   │
│   │  • Mongo Sanitize   │  │   • Community Posts  │  │   • Meta CAPI Dispatcher    │   │
│   └─────────────────────┘  └──────────────────────┘  └─────────────────────────────┘   │
└──────────────┬───────────────────────────┬──────────────────────────────┬──────────────┘
               │                           │                              │
               ▼                           ▼                              ▼
    ┌────────────────────┐      ┌────────────────────┐      ┌──────────────────────────┐
    │      MongoDB       │      │   Redis (ioredis)  │      │   External Integrations  │
    │  • Users & Auth    │      │  • BullMQ Queues   │      │  • Stripe Billing        │
    │  • Subscriptions   │      │  • Socket.io Sync  │      │  • Apple StoreKit 2      │
    │  • Media Catalog   │      │  • Real-time Cache │      │  • Google Play Billing   │
    │  • Comments & Feed │      └────────────────────┘      │  • BunnyCDN Video Stream │
    └────────────────────┘                                  │  • Meta Conversions API  │
                                                            │  • Firebase Cloud Msg    │
                                                            │  • Resend / Listmonk     │
                                                            └──────────────────────────┘
```

---

## 🛠️ Technology Stack & Core Integrations

| Layer                    | Technology                                   | Description                                                                   |
| :----------------------- | :------------------------------------------- | :---------------------------------------------------------------------------- |
| **Runtime & Language**   | **Node.js (v18+)** & **TypeScript**          | Type-safe, high-concurrency runtime with modern ES features.                  |
| **Framework**            | **Express.js (v4.21+)**                      | Modular layered MVC/N-tier architecture.                                      |
| **Database & ODM**       | **MongoDB (v6+)** & **Mongoose (v8+)**       | Schema-enforced document storage with custom indexes and hooks.               |
| **Session Persistence**  | **connect-mongo**                            | Express session persistence in MongoDB collections.                           |
| **Job Queue & Cache**    | **Redis (v6+)**, **IORedis**, **BullMQ**     | Heavy-duty asynchronous task management with retries and dead-letter queues.  |
| **Real-time Engine**     | **Socket.IO** & **@socket.io/redis-adapter** | Bi-directional pub/sub synchronized across all clustered PM2 workers.         |
| **Video Streaming**      | **BunnyCDN Stream API**                      | Direct video uploads, automatic HLS transcoding, secure tokenized streaming.  |
| **Cloud Asset Storage**  | **BunnyCDN Storage Zone** & **Multer**       | Optimized edge delivery for thumbnails, audio tracks, and user avatars.       |
| **Web Payments**         | **Stripe API (v17+)**                        | Customer checkout sessions, webhook handlers, customer portals, trials.       |
| **Mobile Subscriptions** | **Apple StoreKit 2** & **Google Play API**   | Server-to-server receipt validation and real-time webhook status sync.        |
| **Marketing Tracking**   | **Meta Conversions API (CAPI)**              | Server-side tracking for `CompleteRegistration`, `Subscribe`, and `Purchase`. |
| **Transactional Email**  | **Resend API** & **Nodemailer**              | Asynchronously dispatched welcome, OTP verification, and receipt emails.      |
| **Push Notifications**   | **Firebase Admin SDK (FCM)**                 | Scheduled and instant push notifications to mobile devices.                   |
| **Newsletter Marketing** | **Listmonk API**                             | Automatic subscriber list synchronization on registration.                    |
| **Bot Detection**        | **Cloudflare Turnstile**                     | Invisible anti-bot challenge validation on public endpoints.                  |
| **Process Manager**      | **PM2 Cluster Mode**                         | Zero-downtime reloads, load balancing across CPU cores, and log rotation.     |

---

## 📁 Repository Structure

```
yoga-with-jen-backend/
├── src/
│   ├── app/
│   │   ├── middleware/          # Auth guards, rate limiters, validation, file upload
│   │   └── modules/             # Domain modules (Clean N-Tier Architecture)
│   │       ├── admin/           # Admin features (dashboard, videos, challenges, rules)
│   │       ├── auth/            # Login, registration, password resets, tokens
│   │       ├── category/        # Yoga video categories
│   │       ├── comments/        # Community post comments
│   │       ├── community/       # Community post feed
│   │       ├── fcmToken/        # Push notification device tokens
│   │       ├── notification/    # In-app notifications
│   │       ├── package/         # Subscription pricing packages
│   │       ├── scheduledNotification/ # Automated push notification scheduler
│   │       ├── subscription/    # Unified subscription engine (Stripe, Apple, Google)
│   │       ├── todayVideo/      # Daily featured classes
│   │       ├── user/            # User profile and account management
│   │       └── ...              # Other business domains
│   ├── config/                  # Environment variable configuration and parser
│   ├── DB/                      # Database connection, Redis setup, BullMQ setup, security
│   ├── errors/                  # Custom error classes (AppError, ApiError)
│   ├── globalErrorHandler/      # Centralized HTTP error handler
│   ├── helpers/                 # Third-party integration helpers
│   │   ├── bullMQ/              # BullMQ queue instances and background workers
│   │   ├── bunnyCDN/            # Video streaming and storage zone uploaders
│   │   ├── iasWebHook/          # Apple StoreKit 2 & Google RTDN webhook handlers
│   │   ├── metaCapi/            # Meta Conversions API tracking functions
│   │   ├── stripe/              # Stripe checkout sessions & webhook event handlers
│   │   └── listmonkHelper.ts    # Listmonk newsletter synchronization
│   ├── routes/                  # Central API router registry (`/api/v1`)
│   ├── scripts/                 # Queue inspection, maintenance, and monitoring scripts
│   ├── server.ts                # Server bootstrap (Express + HTTP + Socket.IO)
│   ├── utils/                   # Cron jobs, token helpers, file directory utilities
│   └── views/                   # EJS templates for system pages and emails
├── ecosystem.config.js          # PM2 production process configuration
├── docker-compose.yml           # Redis container configuration for development
├── package.json                 # Project scripts and dependencies
└── tsconfig.json                # TypeScript compiler configuration
```

---

## ⚡ Core Business Modules & Workflows

### 1. Unified Tri-Platform Subscriptions

The system supports cross-platform subscriptions with a unified access control system:

-    **Stripe (Web):** Users purchase subscriptions via Stripe Checkout Sessions. The backend processes webhooks (`customer.subscription.created`, `customer.subscription.updated`,
     `customer.subscription.deleted`, `invoice.payment_succeeded`).
     -    **Free Trial Handling:** If a user cancels during an active free trial, access is immediately revoked (`hasAccess: false`). If canceled after billing, access remains valid until the period
          end date (`cancel_at_period_end`).
-    **Apple App Store (iOS):** Uses StoreKit 2 JSON Web Signature (JWS) decoding and receipt validation. Real-time Apple Server-to-Server notifications (v2) update user access automatically.
-    **Google Play (Android):** Subscriptions verified using Google Cloud Service Account credentials and Android Publisher API v3, coupled with Real-time Developer Notifications (RTDN).
-    **Unified Access Flag:** The `User.hasAccess` field provides a rapid, indexed check for frontend and mobile apps to restrict or grant premium content access.

### 2. Meta Conversions API (CAPI) Integration

To preserve conversion tracking despite client-side ad-blockers and iOS privacy restrictions:

-    **Attribution Capture:** Captures client IP, User-Agent, `fbclid`, `_fbp`, and `_fbc` during registration, login, and subscription checkout.
-    **Event Dispatching via BullMQ:** Dispatches events asynchronously via `meta-capi-queue` to prevent HTTP request delays:
     -    `CompleteRegistration`: Triggered upon account creation.
     -    `Subscribe`: Triggered when a subscription is initiated.
     -    `Purchase`: Triggered on `invoice.payment_succeeded` when `amount_paid > 0`.

### 3. Video Management & Secure Streaming

-    Yoga classes are stored on **BunnyCDN Stream**.
-    Videos are automatically transcoded into adaptive bitrate HLS formats (`.m3u8`).
-    Playback URLs are generated with time-limited token authentication to prevent unauthorized downloading or hotlinking.

### 4. Background Job Queues (BullMQ + Redis)

Five specialized background workers operate independently:

1. `email-queue`: Asynchronous dispatch of transactional emails via Resend.
2. `notification-queue`: Dispatches in-app alerts and FCM mobile push notifications.
3. `sms-queue`: Handles SMS notifications via Twilio.
4. `cleanup-queue`: Routine purging of expired logs, stale tokens, and old read notifications.
5. `meta-capi-queue`: Server-to-server delivery of marketing conversion events to Meta.

---

## 📡 API Routing Overview

All REST API endpoints are prefixed with `/api/v1`:

| Endpoint Prefix         | Description                                                                | Access              |
| :---------------------- | :------------------------------------------------------------------------- | :------------------ |
| `/api/v1/auth`          | User registration, login, password reset, token refresh, Turnstile check   | Public / User       |
| `/api/v1/users`         | User profile management, avatar updates, account settings                  | Authenticated       |
| `/api/v1/subscription`  | Checkout sessions, subscription details, transaction history, cancellation | Authenticated       |
| `/api/v1/videos`        | Video library catalog, video playback details, categories                  | Public / Premium    |
| `/api/v1/community`     | Community feed, post creation, likes, and image attachments                | Authenticated       |
| `/api/v1/comments`      | Comments and replies on community posts                                    | Authenticated       |
| `/api/v1/favorite`      | User saved/favorite yoga classes                                           | Authenticated       |
| `/api/v1/today`         | Daily featured yoga class                                                  | Authenticated       |
| `/api/v1/fcmToken`      | Register/unregister device tokens for Firebase Push                        | Authenticated       |
| `/api/v1/notifications` | User notification inbox and mark-as-read actions                           | Authenticated       |
| `/api/v1/admin/*`       | Video library management, user management, challenges, packages            | Admin / Super Admin |

### Webhook Endpoints (Raw/Unauthenticated by Bearer token)

-    `POST /api/v1/stripe/webhook` - Stripe event notifications (validated via `stripe-signature` header).
-    `POST /api/v1/webhooks/apple` - Apple Server-to-Server Notifications v2.
-    `POST /api/v1/webhooks/google` - Google Play RTDN Cloud Pub/Sub webhook.

---

## ⚙️ Environment Variables Reference

A complete `.env.example` is provided in the repository. Key variables include:

```ini
# Application Basics
NODE_ENV=production
PORT=7000
IP_ADDRESS=0.0.0.0
ALLOWED_ORIGINS=https://app.yogawithjen.life,https://dashboard.yogawithjen.life

# Database & Cache
DATABASE_URL=mongodb+srv://<username>:<password>@cluster.mongodb.net/jonowoods?retryWrites=true&w=majority
REDIS_URL=redis://localhost:6379

# Authentication & Security
JWT_SECRET=your_jwt_access_secret_key
JWT_EXPIRE_IN=30d
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key
JWT_REFRESH_EXPIRE_IN=365d
BCRYPT_SALT_ROUNDS=12
TURNSTILE_SECRET_KEY=your_cloudflare_turnstile_secret_key

# Stripe Payment Gateway
STRIPE_SECRET_KYE=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
FRONTEND_URL=https://app.yogawithjen.life

# In-App Purchases (Apple & Google)
APPLE_SHARED_SECRET_KEY=your_apple_app_specific_shared_secret
APPLE_PACKAGE_NAME=com.yoga.users.ios
GOOGLE_PLAY_EMAIL=subscription-manager@<project-id>.iam.gserviceaccount.com
GOOGLE_PLAY_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
ANDROID_PACKAGE_NAME=com.yoga.users

# BunnyCDN Storage & Streaming
BUNNY_CDN_API_KEY=your_storage_api_key
BUNNY_CDN_STORAGE_ZONE=yoga-with-jen-app-storage
BUNNY_STREAM_API_KEY=your_stream_api_key
BUNNY_STREAM_LIBRARY_ID=570985
BUNNY_STREAM_CDN_HOSTNAME=vz-8595fc2c-383.b-cdn.net
BUNNY_TOKEN_AUTH_KEY=your_stream_token_key

# Meta Conversions API (CAPI)
META_PIXEL_ID=your_meta_pixel_id
META_ACCESS_TOKEN=your_meta_system_user_access_token
META_TEST_EVENT_CODE=

# Push Notifications & Emails
FIREBASE_PROJECT_ID=yoga-with-jen
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
RESEND_API_KEY=re_...
EMAIL_FROM=hello@yogawithjen.life

# Newsletter Sync
LISTMONK_URL=https://newsletter.domain.com
LISTMONK_API_USER=api_user
LISTMONK_API_TOKEN=api_token
```

---

## 💻 Local Development Setup

### 1. Prerequisites

-    Node.js v18.0.0 or higher
-    npm v9.0.0 or higher
-    Docker (optional, for local Redis) or local Redis server

### 2. Installation

```bash
# Clone the repository
git clone <repository_url>
cd yoga-with-jen-backend

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env
# Edit .env with your local credentials
```

### 3. Start Local Redis & Server

```bash
# Start Redis via Docker
npm run docker:up

# Seed Super Admin credentials (first-time setup)
npm run seed

# Run server in development mode (with hot-reload)
npm run dev
```

### 4. Build for Production

```bash
# Compile TypeScript to dist/ and copy static views
npm run build

# Start the compiled production build
npm start
```

---

## 📜 Available NPM Scripts

| Command                     | Action                                                                          |
| :-------------------------- | :------------------------------------------------------------------------------ |
| `npm run dev`               | Starts server with `ts-node-dev`, Stripe webhook listener, and Redis container. |
| `npm run build`             | Compiles TypeScript (`tsc`) and copies EJS email views to `dist/views`.         |
| `npm start`                 | Runs the compiled application (`node dist/server.js`).                          |
| `npm run seed`              | Seeds the initial Super Admin account into the database.                        |
| `npm run docker:up`         | Spawns a local Redis instance via Docker Compose.                               |
| `npm run docker:down`       | Shuts down the local Docker Redis container.                                    |
| `npm run queue:health`      | Checks status and connectivity of BullMQ queues.                                |
| `npm run queue:stats`       | Outputs detailed metrics for all queues (waiting, active, failed).              |
| `npm run queue:clean`       | Purges completed and failed queue jobs.                                         |
| `npm run queue:maintenance` | Runs queue diagnostic and cleanup routines.                                     |
| `npm run lint`              | Runs ESLint to check for code quality and syntax issues.                        |
| `npm run format`            | Auto-formats codebase using Prettier.                                           |

---

## 📖 Handover & Deployment Documentation

The repository includes two dedicated, professional handover manuals:

1. **For the Business Owner / Client (Non-Technical):**  
   👉 **[CLIENT_HANDOVER_MANUAL.docx](file:///d:/projects/yoga-with-jen-backend/CLIENT_HANDOVER_MANUAL.docx)** (also available as
   [Markdown](file:///d:/projects/yoga-with-jen-backend/CLIENT_HANDOVER_MANUAL.md))  
   _Explains how the platform works in plain English, user flows, tri-platform subscriptions, BunnyCDN video protection, marketing tracking, admin dashboard operations, and 3rd-party cloud accounts
   ownership._

2. **For DevOps Engineers & Technical Maintainers:**  
   👉 **[HOW_TO_DEPLOY_VPS.docx](file:///d:/projects/yoga-with-jen-backend/HOW_TO_DEPLOY_VPS.docx)** (also available as [Markdown](file:///d:/projects/yoga-with-jen-backend/HOW_TO_DEPLOY_VPS.md))  
   _Step-by-step Ubuntu Linux VPS setup, Node.js 20, Redis, directory permissions, PM2 cluster mode, Nginx reverse proxy with WebSockets, Certbot SSL, and zero-downtime updates._

---

## 👨‍💻 Developer & Maintenance Information

Designed, architected, and maintained with high standards by **Md. Rakibur Rahman**.

-    **GitHub:** [rakiburrahman307](https://github.com/iamrakiburrahman)
-    **LinkedIn:** [Md. Rakibur Rahman](https://www.linkedin.com/in/iamrakiburrahman)
-    **Email:** [rakiburrahman307@gmail.com](mailto:rakiburrahman307@gmail.com)
