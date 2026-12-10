import { model, Schema } from 'mongoose';
import { IPackage, PackageModel } from './package.interface';

const packageSchema = new Schema<IPackage, PackageModel>(
     {
          title: {
               type: String,
               required: true,
          },
          description: {
               type: String,
               required: true,
          },
          price: {
               type: Number,
               required: true,
          },
          priceId: {
               type: String,
               required: function () {
                    return this.subscriptionType === 'web';
               },
          },
          originalPrice: {
               type: Number,
               required: false,
          },
          duration: {
               type: String,
               enum: ['1 month', '3 months', '6 months', '1 year'],
               required: true,
          },
          paymentType: {
               type: String,
               enum: ['Monthly', 'Yearly'],
               required: true,
          },
          productId: {
               type: String,
               required: function () {
                    return this.subscriptionType === 'web';
               },
          },
          googleProductId: {
               type: String,
               required: false, // For Android
          },
          isGoogle: {
               type: Boolean,
               default: false,
          },
          appleProductId: {
               type: String,
               required: false, // For iOS
          },
          subscriptionType: {
               type: String,
               enum: ['web', 'app'],
               required: true,
          },
          discount: {
               type: Number,
               default: 0,
          },
          status: {
               type: String,
               enum: ['active', 'inactive'],
               default: 'active',
          },
          isDeleted: {
               type: Boolean,
               default: false,
          },
     },
     {
          timestamps: true,
     },
);

export const Package = model<IPackage, PackageModel>('Package', packageSchema);
