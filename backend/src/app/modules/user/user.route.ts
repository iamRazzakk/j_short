import express, { NextFunction, Request, Response } from 'express';
import { USER_ROLES } from '../../../enums/user';
import { UserController } from './user.controller';
import { UserValidation } from './user.validation';
import { getSingleFilePath } from '../../../shared/getFilePath';
import auth from '../../middleware/auth';
import fileUploadHandler from '../../middleware/fileUploadHandler';
import validateRequest from '../../middleware/validateRequest';
import AppError from '../../../errors/AppError';
import { StatusCodes } from 'http-status-codes';
const router = express.Router();

router
     .route('/profile')
     .get(auth(USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.SUPER_ADMIN), UserController.getUserProfile)
     .patch(
          auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN, USER_ROLES.USER),
          fileUploadHandler(),
          (req: Request, res: Response, next: NextFunction) => {
               let data: Record<string, any> = {};
               if (req.body && req.body.data) {
                    try {
                         data = typeof req.body.data === 'string' ? JSON.parse(req.body.data) : req.body.data;
                    } catch {
                         return next(new AppError(StatusCodes.BAD_REQUEST, 'Invalid JSON format in req.body.data'));
                    }
               } else if (req.body) {
                    data = { ...req.body };
               }
               const image = getSingleFilePath(req.files, 'image');
               req.body = image ? { ...data, image } : { ...data };
               next();
          },
          validateRequest(UserValidation.updateUserZodSchema),
          UserController.updateProfile,
     );

router.route('/').post(validateRequest(UserValidation.createUserZodSchema), UserController.createUser);
router.delete('/delete', auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), UserController.deleteProfile);

export const UserRouter = router;
