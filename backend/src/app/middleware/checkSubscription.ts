import { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import AppError from '../../errors/AppError';
import { USER_ROLES } from '../../enums/user';
import { User } from '../modules/user/user.model';
import { SubscriptionService } from '../modules/subscription/subscription.service';

const checkSubscription = async (req: Request, res: Response, next: NextFunction) => {
     try {
          const user: any = req.user;
          if (!user) {
               throw new AppError(StatusCodes.UNAUTHORIZED, 'You are not authorized !!');
          }

          // Skip check for Admin and Super Admin
          if (user.role === USER_ROLES.ADMIN || user.role === USER_ROLES.SUPER_ADMIN) {
               return next();
          }

          // Fetch full user details from DB
          const userDetails = await User.findById(user.id);
          if (!userDetails) {
               throw new AppError(StatusCodes.NOT_FOUND, 'This user is not found !!');
          }

          // Use the existing checkSubscriptionAccess logic to check access
          const accessDetails = await SubscriptionService.checkSubscriptionAccess(user.id);

          if (!accessDetails.hasAccess) {
               throw new AppError(StatusCodes.FORBIDDEN, 'You do not have an active subscription. Please subscribe to access this content.');
          }

          next();
     } catch (error) {
          next(error);
     }
};

export default checkSubscription;
