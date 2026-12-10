import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import { IUser } from '../user/user.interface';
import { User } from '../user/user.model';
import config from '../../../config';
import bcrypt from 'bcrypt';
import { USER_ROLES } from '../../../enums/user';
import { AdminPreference } from './adminPreference/adminPreference.model';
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

const toggleIsShown = async () => {
     const isShown = await AdminPreference.findOne({}).select('isShown');
     if (!isShown) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to toggle isShown');
     }
     const updateAdmin = await AdminPreference.findOneAndUpdate({ _id: isShown?._id }, { isShown: !isShown?.isShown }, { new: true });
     return updateAdmin;
};
const toggleIsLeaderboardShown = async () => {
     const leaderboardIsShown = await AdminPreference.findOne({}).select('leaderboardIsShown');
     if (!leaderboardIsShown) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to toggle leaderboardIsShown');
     }
     const updateAdmin = await AdminPreference.findOneAndUpdate({ _id: leaderboardIsShown?._id }, { leaderboardIsShown: !leaderboardIsShown?.leaderboardIsShown }, { new: true });
     return updateAdmin;
};
const updateGreeting = async (payload: { greeting: string }) => {
     const greeting = await AdminPreference.findOne({}).select('greeting');
     if (!greeting) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to update greeting');
     }
     const updateAdmin = await AdminPreference.findOneAndUpdate({ _id: greeting?._id }, { greeting: payload.greeting }, { new: true });
     return updateAdmin;
};
const getAdminPreference = async () => {
     const adminPreference = await AdminPreference.findOne({});
     if (!adminPreference) {
          const createAdminPreference = await AdminPreference.create({
               isShown: true,
               greeting: 'How are you doing today?',
          });
          return createAdminPreference;
     }
     return adminPreference;
};
const getGetting = async () => {
     const adminPreference = await AdminPreference.findOne({}).select('greeting');
     if (!adminPreference) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to get greeting');
     }
     return adminPreference;
};
const getIsShown = async () => {
     const adminPreference = await AdminPreference.findOne({}).select('isShown');
     if (!adminPreference) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to get isShown');
     }
     return adminPreference;
};
const getIsLeaderboardShown = async () => {
     const adminPreference = await AdminPreference.findOne({}).select('leaderboardIsShown');
     if (!adminPreference) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to get leaderboardIsShown');
     }
     return adminPreference;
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
