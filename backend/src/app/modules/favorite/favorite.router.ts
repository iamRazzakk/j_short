import express from 'express';
import auth from '../../middleware/auth';
import { USER_ROLES } from '../../../enums/user';
import { FavoriteVideosController } from './favorite.controller';
import checkSubscription from '../../middleware/checkSubscription';

const router = express.Router();

router.use(auth(USER_ROLES.USER, USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN));
router.use(checkSubscription);

router.post('/:videoId', FavoriteVideosController.likedVideosOrUnlike);
router.get('/', FavoriteVideosController.getFavoriteVideos);
router.get('/watch/:id', FavoriteVideosController.getSingleVideo);
router.delete('/:videoId', FavoriteVideosController.removeLikedVideos);

export const FavoriteVideosRouter = router;
