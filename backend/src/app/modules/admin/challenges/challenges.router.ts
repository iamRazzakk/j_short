import express from 'express';
import auth from '../../../middleware/auth';
import { USER_ROLES } from '../../../../enums/user';
import { ChallengeController } from './challenges.controller';
import fileUploadHandlerbunny from '../../../middleware/fileUploadHandlerbunny';
import checkSubscription from '../../../middleware/checkSubscription';

const router = express.Router();

router.post('/schedule-create', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ChallengeController.createChallengeForSchedule);
router.get('/latest', auth(USER_ROLES.USER, USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), checkSubscription, ChallengeController.getChallenges);
router.get('/single/:id', auth(USER_ROLES.USER, USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), checkSubscription, ChallengeController.singleChallenge);
router.get('/get-challenges-videos/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ChallengeController.getAllCreateChallenge);
router.get('/get-challenges-videos-for-users/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.USER, USER_ROLES.ADMIN), checkSubscription, ChallengeController.getChallenge);
router.post('/mark-video-watched/:videoId', auth(USER_ROLES.USER, USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), checkSubscription, ChallengeController.markVideoAsCompleted);
router.get('/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ChallengeController.singleChallenge);
router.patch('/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), fileUploadHandlerbunny, ChallengeController.updateChallenge);
router.delete('/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ChallengeController.deleteChallenge);
router.post('/shuffle', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ChallengeController.shuffleVideoSerial);
export const ChallengeRoutes = router;
