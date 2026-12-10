import express from 'express';
import auth from '../../middleware/auth';
import { USER_ROLES } from '../../../enums/user';
import { CommunityController } from './community.controller';
import checkSubscription from '../../middleware/checkSubscription';

const router = express.Router();

router.use(auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN));
router.use(checkSubscription);

// Define routes
router.get('/leaderboard', CommunityController.leaderBoard);
router.post('/', CommunityController.createPost);
router.get('/my-post', CommunityController.getSpecificUserPost);
router.get('/', CommunityController.getAllPost);
router.get('/:id', CommunityController.getPost);
router.patch('/:id', CommunityController.editPost);
router.delete('/:id', CommunityController.deletePost);
router.get('/like/:postId', CommunityController.likedPost);

export const CommunityRouter = router;
