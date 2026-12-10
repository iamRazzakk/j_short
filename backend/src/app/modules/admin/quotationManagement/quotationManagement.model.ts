import mongoose, { Schema } from 'mongoose';
import { IQuotation } from './quotationManagement.interface';
const quotationSchema = new Schema(
     {
          quotation: { type: String, required: true },
          priority: { type: Number, required: true, index: true },
          isShown: { type: Boolean, default: false, index: true },
          currentDate: {
               type: String,
               required: false, // Not required - will be set dynamically
          },
     },
     { timestamps: true },
);

export const Quotation = mongoose.model<IQuotation>('Quotation', quotationSchema);
