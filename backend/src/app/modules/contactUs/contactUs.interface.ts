import { Schema } from 'mongoose';

export type TContact = {
     name: string;
     email: string;
     subject: string;
     message: string;
     status: string;
     isReply: boolean;
     reply: string;
     createdBy: Schema.Types.ObjectId;
};
