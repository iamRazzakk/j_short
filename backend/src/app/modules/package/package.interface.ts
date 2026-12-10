import { Model } from 'mongoose';

export type IPackage = {
     title: string;
     description: string;
     price: number;
     originalPrice: number;
     priceId: string;
     duration: '1 month' | '3 months' | '6 months' | '1 year';
     paymentType: 'Monthly' | 'Yearly';
     productId?: string;
     googleProductId?: string;
     appleProductId?: string;
     discount?: number;
     isGoogle?: boolean;
     subscriptionType: 'web' | 'app';
     status: 'active' | 'inactive';
     isDeleted: boolean;
};

export type PackageModel = Model<IPackage, Record<string, unknown>>;
