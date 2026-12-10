import { Types } from 'mongoose';
export enum INotificationType {
     ADMIN = 'ADMIN',
     SUPER_ADMIN = 'SUPER_ADMIN',
     LOGIN = 'LOGIN',
     SYSTEM = 'SYSTEM',
     PAYMENT = 'PAYMENT',
     MESSAGE = 'MESSAGE',
     REFUND = 'REFUND',
     ALERT = 'ALERT',
     ORDER = 'ORDER',
     LOGOUT = 'LOGOUT',
     REPLY = 'REPLY',
}
export interface INotification {
     message: string;
     receiver: Types.ObjectId;
     postId: Types.ObjectId;
     reference?: string;
     sendAt: Date;
     status: 'PENDING' | 'SEND' | 'FAILED';
     referenceModel?: 'Payment' | 'Order' | 'Message';
     screen?: 'DASHBOARD' | 'PAYMENT_HISTORY' | 'PROFILE';
     read: boolean;
     type?: INotificationType;
     title?: string;
}
