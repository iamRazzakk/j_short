import express from 'express';
import { USER_ROLES } from '../../../enums/user';
import { AdminController } from './admin.controller';
import { AdminValidation } from './admin.validation';
import auth from '../../middleware/auth';
import validateRequest from '../../middleware/validateRequest';
const router = express.Router();

router.post('/create-admin', auth(USER_ROLES.SUPER_ADMIN), validateRequest(AdminValidation.createAdminZodSchema), AdminController.createAdmin);
router.get('/get-admin', auth(USER_ROLES.SUPER_ADMIN), AdminController.getAdmin);
router.get('/get-preference', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), AdminController.getAdminPreference);
router.get('/get-getting', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.USER), AdminController.getGetting);
router.get('/get-is-shown', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), AdminController.getIsShown);
router.get('/get-is-leaderboard-shown', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.USER), AdminController.getIsLeaderboardShown);
router.patch('/update-is-shown', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), AdminController.toggleIsShown);
router.patch('/update-is-leaderboard-shown', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), AdminController.toggleIsLeaderboardShown);
router.patch('/update-greeting', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), AdminController.updateGreeting);
router.delete('/:id', auth(USER_ROLES.SUPER_ADMIN), AdminController.deleteAdmin);

export const AdminRoutes = router;
