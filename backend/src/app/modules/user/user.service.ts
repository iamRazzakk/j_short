import { StatusCodes } from 'http-status-codes';
import { JwtPayload, Secret } from 'jsonwebtoken';
import { USER_ROLES } from '../../../enums/user';
import unlinkFile from '../../../shared/unlinkFile';
import { IUser } from './user.interface';
import { User } from './user.model';
import AppError from '../../../errors/AppError';
import stripe from '../../../config/stripe';
import { Subscription } from '../subscription/subscription.model';
import mongoose from 'mongoose';
import { calculateLoginStreak } from '../../../utils/calculateStreak';
import { verifyTurnstile } from '../../../utils/verifyTurnstile';
import { jwtHelper } from '../../../helpers/jwtHelper';
import config from '../../../config';
import { CreatePost } from '../admin/createPost/createPost.model';
import { MetaCapiHelper } from '../../../helpers/metaCapi/metaCapi.helper';

// create user
const createUserToDB = async (payload: IUser) => {
     //set role
     const user = await User.isExistUserByEmail(payload.email);
     if (user) {
          throw new AppError(StatusCodes.CONFLICT, 'Email already exists');
     }
     payload.role = USER_ROLES.USER;
     payload.hasAccess = false;
     payload.isSubscribed = false;
     payload.isFreeTrial = false;
     payload.status = 'active';
     if (!config.cloudflare.disable_captcha) {
          const isHuman = await verifyTurnstile(payload.captchaToken);
          if (!isHuman) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Captcha verification failed');
          }
     }
     const createUser = await User.create(payload);
     if (!createUser) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create user');
     }
     let stripeCustomer;
     try {
          stripeCustomer = await stripe.customers.create({
               email: createUser.email,
               name: createUser.name,
          });
     } catch (error: any) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create Stripe customer';
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, errorMessage);
     }

     createUser.stripeCustomerId = stripeCustomer.id;
     await User.findOneAndUpdate({ _id: createUser._id }, { $set: { stripeCustomerId: stripeCustomer.id } });

     const jwtData = {
          id: createUser._id,
          role: createUser.role,
          email: createUser.email,
          tokenVersion: createUser.tokenVersion ?? 0,
     };

     const accessToken = jwtHelper.createToken(jwtData, config.jwt.jwt_secret as Secret, config.jwt.jwt_expire_in as string);
     const refreshToken = jwtHelper.createToken(jwtData, config.jwt.jwt_refresh_secret as string, config.jwt.jwt_refresh_expire_in as string);

     // Meta CAPI: Track CompleteRegistration asynchronously with full attribution
     MetaCapiHelper.trackRegistration(
          {
               email: createUser.email,
               name: createUser.name,
               externalId: createUser._id.toString(),
               phone: createUser.phone || undefined,
               fbc: createUser.fbc || undefined,
               fbp: createUser.fbp || undefined,
               clientIpAddress: createUser.clientIp || undefined,
               clientUserAgent: createUser.clientUserAgent || undefined,
          },
          undefined,
          {
               eventId: `reg_${createUser._id.toString()}`,
          },
     ).catch(() => {});

     return {
          user: createUser,
          accessToken,
          refreshToken,
     };
};


// get user profile
const getUserProfileFromDB = async (user: JwtPayload): Promise<Partial<IUser>> => {
     const { id } = user;

     const isExistUser = await User.isExistUserById(id);

     if (!isExistUser) {
          throw new AppError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
     }

     const loginCount = calculateLoginStreak(isExistUser.lastLogin, isExistUser.loginCount, isExistUser.timezone);

     let userData = isExistUser;

     if (loginCount !== isExistUser.loginCount) {
          const updated = await User.findByIdAndUpdate(
               isExistUser._id,
               {
                    $set: {
                         lastLogin: new Date(),
                         loginCount,
                    },
               },
               { new: true },
          );

          if (updated) {
               userData = updated;
          }
     }

     return userData;
};

// update user profile
const updateProfileToDB = async (user: JwtPayload, payload: Partial<IUser>): Promise<Partial<IUser | null>> => {
     const { id } = user;
     const isExistUser = await User.isExistUserById(id);
     if (!isExistUser) {
          throw new AppError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
     }

     //unlink file here
     if (payload.image && isExistUser.image) {
          unlinkFile(isExistUser.image);
     }

     // Security: Strict Whitelist of editable fields to prevent Mass Assignment & Privilege Escalation
     const allowedUpdates: Record<string, any> = {};
     if (payload.name !== undefined) allowedUpdates.name = payload.name;
     if (payload.phone !== undefined) allowedUpdates.phone = payload.phone;
     if ((payload as any).contact !== undefined && payload.phone === undefined) {
          allowedUpdates.phone = (payload as any).contact;
     }
     if (payload.address !== undefined) allowedUpdates.address = payload.address;
     if (payload.image !== undefined) allowedUpdates.image = payload.image;
     if (payload.timezone !== undefined) allowedUpdates.timezone = payload.timezone;
     if (payload.password !== undefined) allowedUpdates.password = payload.password;

     const updateDoc = await User.findOneAndUpdate(
          { _id: id },
          { $set: allowedUpdates },
          {
               new: true,
               runValidators: true,
          },
     );

     return updateDoc;
};

const verifyUserPassword = async (userId: string, password: string) => {
     // Add validation for the password parameter
     if (!password) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Password is required.');
     }

     const user = await User.findById(userId).select('+password');

     if (!user) {
          throw new AppError(StatusCodes.NOT_FOUND, 'User not found.');
     }

     // Add validation for the stored password
     if (!user.password) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'User password not found. This account may not have a password set.');
     }

     const isPasswordValid = await User.isMatchPassword(password, user.password);
     return isPasswordValid;
};
const deleteUser = async (id: string) => {
     const session = await mongoose.startSession();
     session.startTransaction();

     try {
          // Fix: Get the user first, then check if it exists
          const isExistUser = await User.findById(id).session(session);

          if (!isExistUser) {
               throw new AppError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
          }

          // Handle image deletion
          if (isExistUser.image) {
               await unlinkFile(isExistUser.image);
          }

          const userDeletionResult = await User.findByIdAndDelete(id).session(session);
          if (!userDeletionResult) {
               throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to delete user');
          }

          // Fix: Find subscription with session
          const subscription = await Subscription.findOne({ userId: id }).session(session);
          if (subscription) {
               await Subscription.deleteMany({ userId: id }).session(session);
          }
          const post = await CreatePost.findOne({ userId: id }).session(session);
          if (post) {
               await CreatePost.deleteMany({ userId: id }).session(session);
          }

          await session.commitTransaction();
          return true;
     } catch (error) {
          await session.abortTransaction();
          throw error;
     } finally {
          session.endSession();
     }
};

/**
 * Find user by Stripe Customer ID with fallback to Subscription and Stripe API
 */
const findUserByStripeCustomerId = async (customerId: string) => {
     if (!customerId) return null;

     // 1. Direct lookup by stripeCustomerId field
     let user = await User.findOne({ stripeCustomerId: customerId });
     if (user) return user;

     // 2. Lookup via Subscription model associated with customerId
     const subscription = await Subscription.findOne({ customerId });
     if (subscription && subscription.userId) {
          user = await User.findById(subscription.userId);
          if (user) {
               // Update stripeCustomerId if it was missing
               if (!user.stripeCustomerId) {
                    await User.findByIdAndUpdate(user._id, { stripeCustomerId: customerId });
               }
               return user;
          }
     }

     // 3. Fallback: Retrieve customer from Stripe API and match by customer email
     try {
          const customer = await stripe.customers.retrieve(customerId);
          if (customer && !customer.deleted && 'email' in customer && customer.email) {
               user = await User.findOne({ email: customer.email });
               if (user) {
                    if (!user.stripeCustomerId) {
                         await User.findByIdAndUpdate(user._id, { stripeCustomerId: customerId });
                    }
                    return user;
               }
          }
     } catch (err) {
          // Stripe retrieval failed or customer does not exist
     }

     return null;
};

export const UserService = {
     createUserToDB,
     getUserProfileFromDB,
     updateProfileToDB,
     deleteUser,
     verifyUserPassword,
     findUserByStripeCustomerId,
};
