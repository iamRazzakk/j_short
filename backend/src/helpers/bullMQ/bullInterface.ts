// ==========================================
// JOB DATA TYPES
// ==========================================
export interface EmailJobData {
     to: string;
     subject: string;
     template?: string;
     data?: Record<string, any>;
     attachments?: Array<{
          filename: string;
          path?: string;
          content?: Buffer;
     }>;
}

export interface NotificationJobData {
     userId?: string; // undefined hole all users
     title?: string;
     message: string;
     type?:
          | 'INFO'
          | 'SUCCESS'
          | 'WARNING'
          | 'ERROR'
          | 'ADMIN'
          | 'SYSTEM'
          | 'PAYMENT'
          | 'MESSAGE'
          | 'REFUND'
          | 'ALERT'
          | 'ORDER'
          | 'DELIVERY'
          | 'CANCELLED'
          | 'WITHDRAWAL_APPROVED'
          | 'WITHDRAWAL_REJECTED'
          | 'REQUESTED'
          | 'NEW_FOLLOWER'
          | 'UNFOLLOW'
          | 'SUSPENDED'
          | 'REPORT'
          | 'APPROVED'
          | 'REJECTED'
          | 'SUCCESS'
          | 'TRUSTED';

     channels?: Array<'push' | 'in-app' | 'socket'>;
     data?: any;
     reference?: string; // MongoDB ObjectId
     referenceModel?: 'PAYMENT' | 'ORDER' | 'MESSAGE' | 'REFUND' | 'ALERT' | 'DELIVERY' | 'CANCELLED';
     screen?: 'DASHBOARD' | 'PAYMENT_HISTORY' | 'PROFILE';
}

export interface SMSJobData {
     phone: string;
     message: string;
     countryCode?: string;
}

export interface CleanupJobData {
     type: 'old-notifications' | 'completed-jobs' | 'failed-jobs' | 'all-notifications';
     olderThan?: number; // Days
}

export interface MetaCapiJobData {
     eventName: string;
     eventTime?: number;
     eventId?: string;
     eventSourceUrl?: string;
     actionSource?: 'website' | 'app' | 'system_generated' | 'email' | 'other';
     userData: {
          email?: string;
          phone?: string;
          firstName?: string;
          lastName?: string;
          name?: string;
          clientIpAddress?: string;
          clientUserAgent?: string;
          fbc?: string;
          fbp?: string;
          country?: string;
          city?: string;
          zip?: string;
          externalId?: string;
     };
     customData?: Record<string, any>;
}

export enum JobPriority {
     CRITICAL = 1,
     HIGH = 2,
     NORMAL = 3,
     LOW = 4,
     VERY_LOW = 5,
}
export interface QueueStats {
     name: string;
     waiting: number;
     active: number;
     completed: number;
     failed: number;
     delayed: number;
     paused: boolean;
     total: number;
}
