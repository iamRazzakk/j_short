import express from 'express';
import { CommentsController } from './vidoeComments.controller';
import validateRequest from '../../middleware/validateRequest';
import { CommentsValidationSchema } from './vidoeComments.validation';
import auth from '../../middleware/auth';
import { USER_ROLES } from '../../../enums/user';
import checkSubscription from '../../middleware/checkSubscription';

const router = express.Router();

router.use(auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN));
router.use(checkSubscription);

// Define routes
router.post('/create', validateRequest(CommentsValidationSchema.createCommentsSchema), CommentsController.createComment);
router.get('/all-comments', CommentsController.getAllVideoComments);
router.get('/:videoId', CommentsController.getComments);
router.post('/like/:commentId', CommentsController.likeComment);
router.post('/reply/:commentId', validateRequest(CommentsValidationSchema.createCommentsSchema), CommentsController.replyToComment);
router.patch('/edit/:commentId', validateRequest(CommentsValidationSchema.createCommentsSchema), CommentsController.editComment);
router.delete('/delete/:commentId', CommentsController.deleteComment);

export const VideoCommentRouter = router;
