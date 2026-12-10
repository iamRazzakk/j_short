import { Router } from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middleware/auth';
import { ContactController } from './contactUs.controller';

const router = Router();

router.post('/create-contact', auth(USER_ROLES.USER, USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), ContactController.createContact);
router.get('/', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ContactController.getAllContacts);
router.get('/single-contact/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ContactController.getSingleContact);
router.delete('/delete/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ContactController.deleteContact);
router.delete('/delete-all', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ContactController.deleteAllContacts);
router.post('/reply/:id', auth(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN), ContactController.replyToUser);

export const ContactRoutes = router;
