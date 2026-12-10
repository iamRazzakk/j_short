import express from 'express';
import auth from '../../middleware/auth';
import { USER_ROLES } from '../../../enums/user';
import { ExploreController } from './explore.controller';
import checkSubscription from '../../middleware/checkSubscription';

const router = express.Router();

router.use(auth(USER_ROLES.USER, USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN));
router.use(checkSubscription);

router.get('/letest-class', ExploreController.letestVideos);
router.get('/', ExploreController.getAllCategories);

export const ExploreRoutes = router;
