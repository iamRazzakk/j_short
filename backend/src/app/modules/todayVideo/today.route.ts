import express from 'express';
import { TodayVideoController } from './today.controller';
import auth from '../../middleware/auth';
import { USER_ROLES } from '../../../enums/user';
import checkSubscription from '../../middleware/checkSubscription';
const router = express.Router();

router.get('/', auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), checkSubscription, TodayVideoController.getTodayVideo);
router.get('/playlist', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), TodayVideoController.getTodayPlaylist);
router.post('/playlist', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), TodayVideoController.addVideosToPlaylist);
router.delete('/playlist/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), TodayVideoController.removeVideoFromPlaylist);
router.patch('/playlist/order', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), TodayVideoController.updatePlaylistOrder);
router.get('/:id', auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), checkSubscription, TodayVideoController.getSingleTodayVideo);
export const TodayVideoRoutes = router;
