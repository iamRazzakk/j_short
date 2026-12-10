import express from 'express';
import auth from '../../../middleware/auth';
import { USER_ROLES } from '../../../../enums/user';
import { videoManagementController } from './videoManagement.controller';
import fileUploadHandlerbunny from '../../../middleware/fileUploadHandlerbunny';
import validateRequest from '../../../middleware/validateRequest';
import { VideoValidationSchema } from './videoManagement.validation';

const router = express.Router();
router.get('/videos', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), videoManagementController.getAllVideos);
router.get('/videos/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), videoManagementController.getSingleVideoForAdmin);
// router.post(
//     '/generate-upload-url',
//     videoManagementController.generateUploadUrl
// );
// router.post('/generate-upload-url', videoManagementController.generateUploadUrl);
// Multer config for chunk uploads

// router.get('/refresh-urls/:videoId', (req, res) => {
//      videoController.refreshVideoUrls(req, res);
// });
router.post('/save-metadata', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), videoManagementController.saveVideoMetadata);
router.post('/thumbnail', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), fileUploadHandlerbunny, videoManagementController.uploadThumbnail);
router.post('/upload-video', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), videoManagementController.saveVideoMetadata);
router.put('/update-video/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), fileUploadHandlerbunny, videoManagementController.updateVideos);
router.put('/video-status/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), validateRequest(VideoValidationSchema.videoStatusValidation), videoManagementController.statusChange);
router.delete('/video-delete/:id', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), videoManagementController.removeVideos);
router.post('/copy-video', auth(USER_ROLES.SUPER_ADMIN, USER_ROLES.ADMIN), videoManagementController.copyVideo);
// POST /videos/:videoId/comments

export const VideoManagementRoute = router;
