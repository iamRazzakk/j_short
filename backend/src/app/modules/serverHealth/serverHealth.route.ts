import express from 'express';
import { ServerHealthControllers } from './serverHealth.controller';
import auth from '../../middleware/auth';
import { USER_ROLES } from '../../../enums/user';

const router = express.Router();

router.get('/', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ServerHealthControllers.serverHealth);
export const ServerHealthRoutes = router;
