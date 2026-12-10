import { StatusCodes } from 'http-status-codes';
import { IPackage } from './package.interface';
import { Package } from './package.model';
import mongoose from 'mongoose';
import { createSubscriptionProduct } from '../../../helpers/stripe/createSubscriptionProductHelper';
import stripe from '../../../config/stripe';
import AppError from '../../../errors/AppError';
import QueryBuilder from '../../builder/QueryBuilder';
import { updateSubscriptionInfo } from '../../../helpers/stripe/updateSubscriptionProductInfo';
import { errorLogger } from '../../../shared/logger';

const createPackageToDB = async (payload: IPackage): Promise<IPackage | null> => {
     const rawPrice = Number(payload.price);
     const discount = payload.discount ? Number(payload.discount) : 0;

     if (discount < 0 || discount > 100) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Discount must be between 0 and 100');
     }

     const originalPrice = payload.originalPrice ? Number(payload.originalPrice) : rawPrice;
     payload.originalPrice = originalPrice;

     const finalPrice = discount > 0 ? rawPrice - (rawPrice * discount) / 100 : rawPrice;
     payload.price = Number(finalPrice.toFixed(2));

     // =====================================================
     //  SCENARIO A: WEB SUBSCRIPTION (Stripe)
     // =====================================================
     if (payload.subscriptionType === 'web') {
          const productPayload = {
               title: payload.title,
               description: payload.description,
               duration: payload.duration,
               price: payload.price,
               discount: discount,
          };
          const product = await createSubscriptionProduct(productPayload);

          if (!product) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create subscription product in Stripe');
          }

          payload.priceId = product.priceId;
          payload.productId = product.productId;
     }

     // =====================================================
     //  SCENARIO B: APP SUBSCRIPTION (In-App Purchase)
     // =====================================================
     else if (payload.subscriptionType === 'app') {
          // Check if at least one Store ID is provided
          if (!payload.googleProductId && !payload.appleProductId) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'App subscription requires at least a Google Product ID or Apple Product ID');
          }
          if (payload.isGoogle) {
               payload.googleProductId = payload.googleProductId || '';
          } else {
               payload.appleProductId = payload.appleProductId || '';
          }
          payload.priceId = '';
          payload.productId = '';
     }

     // =====================================================
     //  FINAL STEP: SAVE TO DB
     // =====================================================
     const result = await Package.create(payload);

     if (!result) {
          // ROLLBACK: If DB save fails and it was a Web package, clean up Stripe
          if (payload.subscriptionType === 'web' && payload.productId) {
               await stripe.products.del(payload.productId);
          }
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create Package in Database');
     }

     return result;
};

const updatePackageToDB = async (id: string, payload: Partial<IPackage>): Promise<IPackage | null> => {
     const isExistPackage: any = await Package.findById(id);
     if (!isExistPackage) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Package not found');
     }

     const rawPrice = payload.price !== undefined ? Number(payload.price) : isExistPackage.originalPrice || isExistPackage.price;
     const discount = payload.discount !== undefined ? Number(payload.discount) : isExistPackage.discount || 0;

     if (discount < 0 || discount > 100) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Discount must be between 0 and 100');
     }

     payload.originalPrice = rawPrice;
     payload.discount = discount;
     const finalPrice = discount > 0 ? rawPrice - (rawPrice * discount) / 100 : rawPrice;
     payload.price = Number(finalPrice.toFixed(2));

     const subscriptionType = payload.subscriptionType || isExistPackage.subscriptionType;

     // Only update Stripe if it's a web subscription and has a productId
     if (subscriptionType === 'web' && isExistPackage.productId) {
          const updatePayload: Partial<IPackage> = {
               title: payload.title || isExistPackage.title,
               description: payload.description || isExistPackage.description,
               duration: payload.duration || isExistPackage.duration,
               price: payload.price,
          };
          const updatedProduct = await updateSubscriptionInfo(isExistPackage.productId, updatePayload);

          if (!updatedProduct) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to update subscription product in Stripe');
          }

          payload.priceId = updatedProduct.priceId;
          payload.productId = updatedProduct.productId;
     }

     const updatedPackage = await Package.findByIdAndUpdate(id, payload, {
          new: true,
          runValidators: true,
     });

     if (!updatedPackage) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to update package');
     }

     return updatedPackage;
};

const getPackageFromDB = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(Package.find({ isDeleted: false }), query);
     const packages = await queryBuilder.filter().sort().paginate().fields().sort().modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return {
          packages,
          meta,
     };
};
const getPackageByUserFromDB = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(Package.find({ isDeleted: false, status: 'active' }), query);
     const packages = await queryBuilder.filter().sort().paginate().fields().sort().modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return {
          packages,
          meta,
     };
};

const getPackageDetailsFromDB = async (id: string): Promise<IPackage | null> => {
     if (!mongoose.Types.ObjectId.isValid(id)) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Invalid ID');
     }
     const result = await Package.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Package not found');
     }
     return result;
};

const deletePackageToDB = async (id: string): Promise<IPackage | null> => {
     const isExistPackage: any = await Package.findById(id);
     if (!isExistPackage) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Package not found');
     }

     try {
          // Get all prices for the Stripe product
          const prices = await stripe.prices.list({ product: isExistPackage.productId });

          // Deactivate all prices associated with the product
          for (const price of prices.data) {
               if (price.active) {
                    await stripe.prices.update(price.id, { active: false });
               }
          }

          // Archive the product instead of deleting it
          // This is the recommended approach when you have associated prices
          await stripe.products.update(isExistPackage.productId, {
               active: false,
               metadata: {
                    deleted_at: new Date().toISOString(),
                    deleted_by: 'system', // or pass user info if available
               },
          });

          // Update the package status in your DB
          const result = await Package.findByIdAndUpdate(
               { _id: id },
               {
                    status: 'inactive',
                    isDeleted: true,
                    deletedAt: new Date(), // Add timestamp for when it was deleted
               },
               { new: true },
          );

          if (!result) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to delete Package');
          }

          return result;
     } catch (stripeError: any) {
          // Handle Stripe-specific errors
          if (stripeError.type === 'StripeInvalidRequestError') {
               // If the product doesn't exist in Stripe, just update the DB
               errorLogger.error(`Stripe product ${isExistPackage.productId} not found, updating DB only`);

               const result = await Package.findByIdAndUpdate(
                    { _id: id },
                    {
                         status: 'inactive',
                         isDeleted: true,
                         deletedAt: new Date(),
                    },
                    { new: true },
               );

               return result;
          }

          // Re-throw other errors
          throw new AppError(StatusCodes.BAD_REQUEST, `Failed to delete package: ${stripeError.message}`);
     }
};

export const PackageService = {
     createPackageToDB,
     updatePackageToDB,
     getPackageFromDB,
     getPackageDetailsFromDB,
     deletePackageToDB,
     getPackageByUserFromDB,
};
