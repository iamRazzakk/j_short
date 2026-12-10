import express from 'express';
import auth from '../../../middleware/auth';
import { USER_ROLES } from '../../../../enums/user';
import { ChallengeController } from './challengesCategory.controller';
import fileUploadHandler from '../../../middleware/fileUploadHandler';
import parseFileData from '../../../middleware/parseFileData';
import { FOLDER_NAMES } from '../../../../enums/files';

const router = express.Router();

router.get('/get-all-challenge-category', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ChallengeController.getAllChallengeCategory);
router.get('/get-all-challenge-category-for-user', auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ChallengeController.getAllChallengeCategoryForUser);
router.post('/all-challenge-category-shuffle', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ChallengeController.shuffleCategorySerial);
router.get('/get-single-challenge-category/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ChallengeController.getSingleChallengeCategory);
router.put('/update-challenge-category-status/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ChallengeController.statusUpdate);
router.patch('/update-challenge-category/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), fileUploadHandler(), parseFileData(FOLDER_NAMES.IMAGE), ChallengeController.updateChallengeCategory);
router.delete('/delete-challenge-category/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ChallengeController.deleteChallengeCategory);
router.post('/create-challenge-category', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), fileUploadHandler(), parseFileData(FOLDER_NAMES.IMAGE), ChallengeController.createChallengeCategory);

export const ChallengeCategoryRoutes = router;
