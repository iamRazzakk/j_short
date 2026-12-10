import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { UserService } from './user.service';
import config from '../../../config';
import bcrypt from 'bcrypt';
const createUser = catchAsync(async (req, res) => {
     const { ...userData } = req.body;

     // Extract client IP (handle proxy / reverse proxy headers)
     const forwardedFor = req.headers['x-forwarded-for'];
     const clientIp = typeof forwardedFor === 'string' ? forwardedFor.split(',')[0].trim() : Array.isArray(forwardedFor) ? forwardedFor[0].trim() : req.socket.remoteAddress || req.ip || '';

     // Extract Client User-Agent
     const clientUserAgent = (req.headers['user-agent'] as string) || userData.clientUserAgent || '';

     // Extract Meta cookies / values (from body or cookies)
     let fbc = userData.fbc || userData._fbc || (req as any).cookies?._fbc || '';
     const fbp = userData.fbp || userData._fbp || (req as any).cookies?._fbp || '';
     const fbclid = userData.fbclid || (req.query.fbclid as string) || '';

     // If fbclid is present but _fbc is not yet available, preserve/create the proper fbc value according to Meta format: fb.1.${creationTimeInMs}.${fbclid}
     if (fbclid && !fbc) {
          fbc = `fb.1.${Date.now()}.${fbclid}`;
     }

     userData.clientIp = clientIp;
     userData.clientUserAgent = clientUserAgent;
     userData.fbc = fbc;
     userData.fbp = fbp;
     userData.fbclid = fbclid;

     const result = await UserService.createUserToDB(userData);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'User created successfully',
          data: result,
     });
});

const getUserProfile = catchAsync(async (req, res) => {
     const user: any = req.user;
     const result = await UserService.getUserProfileFromDB(user);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Profile data retrieved successfully',
          data: result,
     });
});

//update profile
const updateProfile = catchAsync(async (req, res) => {
     const user: any = req.user;
     // Security: Disallow modifying sensitive / privileged fields
     const sensitiveFields = ['role', 'hasAccess', 'isSubscribed', 'isFreeTrial', 'status', 'verified', 'tokenVersion', 'stripeCustomerId', 'subscription', 'milestones', 'loginCount', 'isDeleted'];
     for (const field of sensitiveFields) {
          if (field in req.body) {
               delete req.body[field];
          }
     }
     // If password is provided
     if (req.body.password) {
          req.body.password = await bcrypt.hash(req.body.password, Number(config.bcrypt_salt_rounds));
     }

     const result = await UserService.updateProfileToDB(user, req.body);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Profile updated successfully',
          data: result,
     });
});
//delete profile
const deleteProfile = catchAsync(async (req, res) => {
     const { id }: any = req.user;
     const { password } = req.body;
     const isUserVerified = await UserService.verifyUserPassword(id, password);
     if (!isUserVerified) {
          return sendResponse(res, {
               success: false,
               statusCode: StatusCodes.UNAUTHORIZED,
               message: 'Incorrect password. Please try again.',
          });
     }

     const result = await UserService.deleteUser(id);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Profile deleted successfully',
          data: result,
     });
});

export const UserController = {
     createUser,
     getUserProfile,
     updateProfile,
     deleteProfile,
};
