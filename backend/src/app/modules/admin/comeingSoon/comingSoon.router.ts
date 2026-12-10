import express from 'express';
import auth from '../../../middleware/auth';
import { USER_ROLES } from '../../../../enums/user';
import { ComingSoonController } from './comingSoon.controller';
import fileUploadHandlerbunny from '../../../middleware/fileUploadHandlerbunny';

const router = express.Router();

router.post('/create', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), fileUploadHandlerbunny, ComingSoonController.createComingSoon);
router.get('/', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ComingSoonController.getAllComingSoon);
router.get('/latest', auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ComingSoonController.getComingSoonContentLatest);
router.get('/latest/:id', auth(USER_ROLES.USER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ComingSoonController.singleComingSoonLatest);
router.get('/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ComingSoonController.singleComingSoon);
router.patch('/isReady/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ComingSoonController.updateIsReady);
router.patch('/status-update', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ComingSoonController.updateComingSoonStatus);
router.patch('/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), fileUploadHandlerbunny, ComingSoonController.updateComingSoon);
router.delete('/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ComingSoonController.deleteComingSoon);

export const ComingSoonRoutes = router;
