import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import { IUser } from '../user/user.interface';
import { User } from '../user/user.model';
import config from '../../../config';
import bcrypt from 'bcrypt';
import { USER_ROLES } from '../../../enums/user';
import { AdminPreference } from './adminPreference/adminPreference.model';
import { errorLogger, logger } from '../../../shared/logger';
const createAdminToDB = async (payload: IUser): Promise<IUser> => {
     const createAdmin: any = await User.create(payload);
     if (!createAdmin) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create Admin');
     }
     const dcryptPass = await bcrypt.hash(payload.password, Number(config.bcrypt_salt_rounds));
     if (createAdmin) {
          await User.findByIdAndUpdate(
               { _id: createAdmin?._id },
               { verified: true, isSubscribed: true, isFreeTrial: false, hasAccess: true, password: dcryptPass, role: USER_ROLES.ADMIN },
               { new: true },
          );
     }
     return createAdmin;
};

const deleteAdminFromDB = async (id: any): Promise<IUser | undefined> => {
     const isExistAdmin = await User.findByIdAndDelete(id);
     if (!isExistAdmin) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to delete Admin');
     }
     return;
};

const getAdminFromDB = async (): Promise<IUser[]> => {
     const admins = await User.find({ role: 'ADMIN' }).select('name email phone role createdAt');
     return admins;
};

const DEFAULT_PREFERENCE = {
     greeting: 'How are you doing today?',
     isShown: true,
     leaderboardIsShown: false,
};

/**
 * Logs the real database error (with context) and rethrows a client-safe AppError.
 * AppErrors raised intentionally are passed through untouched.
 */
const handlePreferenceError = (context: string, error: unknown): never => {
     if (error instanceof AppError) throw error;
     errorLogger.error(`[AdminPreference] ${context}: ${error instanceof Error ? error.stack || error.message : String(error)}`);
     throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, `Failed to ${context}`);
};

/**
 * Returns the single AdminPreference document, creating it with defaults if it does not exist yet,
 * and backfilling any fields missing from documents created before those fields were added.
 */
const ensurePreference = async () => {
     const preference = await AdminPreference.findOneAndUpdate({}, { $setOnInsert: DEFAULT_PREFERENCE }, { new: true, upsert: true, setDefaultsOnInsert: true });

     const backfill: Record<string, unknown> = {};
     const raw = preference.toObject() as unknown as Record<string, unknown>;
     for (const [key, value] of Object.entries(DEFAULT_PREFERENCE)) {
          if (raw[key] === undefined || raw[key] === null) backfill[key] = value;
     }
     if (Object.keys(backfill).length) {
          logger.info(`[AdminPreference] Backfilling missing fields: ${Object.keys(backfill).join(', ')}`);
          await AdminPreference.updateOne({ _id: preference._id }, { $set: backfill });
     }
     return preference;
};

const toggleIsShown = async () => {
     try {
          const preference = await ensurePreference();
          return await AdminPreference.findOneAndUpdate({ _id: preference._id }, { isShown: !preference.isShown }, { new: true });
     } catch (error) {
          return handlePreferenceError('toggle isShown', error);
     }
};
const toggleIsLeaderboardShown = async () => {
     try {
          const preference = await ensurePreference();
          return await AdminPreference.findOneAndUpdate({ _id: preference._id }, { leaderboardIsShown: !preference.leaderboardIsShown }, { new: true });
     } catch (error) {
          return handlePreferenceError('toggle leaderboardIsShown', error);
     }
};
const updateGreeting = async (payload: { greeting: string }) => {
     try {
          const preference = await ensurePreference();
          return await AdminPreference.findOneAndUpdate({ _id: preference._id }, { greeting: payload.greeting }, { new: true });
     } catch (error) {
          return handlePreferenceError('update greeting', error);
     }
};
const getAdminPreference = async () => {
     try {
          const preference = await ensurePreference();
          return await AdminPreference.findById(preference._id);
     } catch (error) {
          return handlePreferenceError('get preference', error);
     }
};
const getGetting = async () => {
     try {
          const preference = await ensurePreference();
          return await AdminPreference.findById(preference._id).select('greeting');
     } catch (error) {
          return handlePreferenceError('get greeting', error);
     }
};
const getIsShown = async () => {
     try {
          const preference = await ensurePreference();
          return await AdminPreference.findById(preference._id).select('isShown');
     } catch (error) {
          return handlePreferenceError('get isShown', error);
     }
};
const getIsLeaderboardShown = async () => {
     try {
          const preference = await ensurePreference();
          return await AdminPreference.findById(preference._id).select('leaderboardIsShown');
     } catch (error) {
          return handlePreferenceError('get leaderboardIsShown', error);
     }
};
export const AdminService = {
     createAdminToDB,
     deleteAdminFromDB,
     getAdminFromDB,
     toggleIsShown,
     getAdminPreference,
     updateGreeting,
     getGetting,
     getIsShown,
     getIsLeaderboardShown,
     toggleIsLeaderboardShown,
};
