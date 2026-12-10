import express from 'express';
import { BookmarkController } from './bookmark.controller';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middleware/auth';
import checkSubscription from '../../middleware/checkSubscription';

const router = express.Router();

router.use(auth(USER_ROLES.USER, USER_ROLES.ADMIN));
router.use(checkSubscription);

router.get('/', BookmarkController.getBookmark);
router.post('/:id', BookmarkController.toggleBookmark);

export const BookmarkRoutes = router;
