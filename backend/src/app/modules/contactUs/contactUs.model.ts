import { model, Schema } from 'mongoose';
import { TContact } from './contactUs.interface';

const contactSchema = new Schema<TContact>(
     {
          name: {
               type: String,
               required: true,
          },
          email: {
               type: String,
               required: true,
          },
          subject: {
               type: String,
               required: true,
          },
          message: {
               type: String,
               required: true,
          },
          status: {
               type: String,
               default: 'pending',
          },
          isReply: {
               type: Boolean,
               required: false,
               default: false,
          },
          reply: {
               type: String,
               required: false,
          },
          createdBy: {
               type: Schema.Types.ObjectId,
               required: false,
               default: null,
               ref: 'User',
          },
     },
     {
          timestamps: true,
     },
);

export const Contact = model<TContact>('Contact', contactSchema);
