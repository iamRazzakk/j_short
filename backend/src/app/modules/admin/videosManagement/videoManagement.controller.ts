import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../../shared/catchAsync';
import sendResponse from '../../../../shared/sendResponse';
import { videoManagementService } from './videoManagement.service';
import config from '../../../../config';

// get all videos
const getAllVideos = catchAsync(async (req, res) => {
     const result = await videoManagementService.getVideos(req.query);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Videos retrieved successfully',
          data: result.videos,
          pagination: result.meta,
     });
});

// =========================================================================================
// const generateUploadUrl = catchAsync(async (req, res) => {

//      const result = await videoManagementService.generateUploadUrl(req.body);
//      sendResponse(res, {
//           success: true,
//           statusCode: StatusCodes.OK,
//           message: 'Upload URL generated successfully',
//           data: result,
//      });
// });
// const generateUploadUrl = catchAsync(async (req, res) => {
//      const result = await videoServiceBoth.uploadVideo(req);
//      console.log(result, '=============================');
//      sendResponse(res, {
//           success: true,
//           statusCode: StatusCodes.OK,
//           message: 'Upload URL generated successfully',
//           data: result,
//      });
// });
// Upload chunk endpoint

// save video metadata
const saveVideoMetadata = catchAsync(async (req, res) => {
     const { id } = req.user as { id: string };
     const result = await videoManagementService.saveVideoMetadata(id, req.body);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Video metadata saved successfully',
          data: result,
     });
});
// upload thumbnail
const uploadThumbnail = catchAsync(async (req, res) => {
     const result = await videoManagementService.uploadThumbnail(req.body);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Thumbnail uploaded successfully',
          data: result,
     });
});
// ======================================================================================
// get all videos
const getSingleVideoForAdmin = catchAsync(async (req, res) => {
     const result = await videoManagementService.getSingleVideoForAdmin(req.params.id);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Videos retrieved successfully',
          data: result,
     });
});
// add videos
const addVideos = catchAsync(async (req, res) => {
     const { id } = req.user as { id: string };
     req.body.uploadedBy = id;
     req.body.thumbnailUrl = req.body.thumbnailUrl || `https://vz-${process.env.BUNNY_STREAM_CDN_HOSTNAME}.b-cdn.net/${req.body.videoId}/thumbnail.jpg`;
     req.body.libraryId = config.bunnyCDN.stream_library_id as string;
     console.log(req.body);
     const result = await videoManagementService.addVideo(req.body);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Video uploaded successfully',
          data: result,
     });
});
// update videos
const updateVideos = catchAsync(async (req, res) => {
     const { id } = req.params;
     const result = await videoManagementService.updateVideo(id, req.body);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Videos updated successfully',
          data: result,
     });
});
// status change videos
const statusChange = catchAsync(async (req, res) => {
     const { id } = req.params;
     const { status } = req.body;
     await videoManagementService.statusChangeVideo(id, status);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Videos status changes successfully',
     });
});
const removeVideos = catchAsync(async (req, res) => {
     const { id } = req.params;
     await videoManagementService.removeVideo(id);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Videos deleted successfully',
          data: {},
     });
});

const copyVideo = catchAsync(async (req, res) => {
     const { videoIds, categoryId, subCategoryId } = req.body;
     const result = await videoManagementService.copyVideo(videoIds, categoryId, subCategoryId);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Video copy successfully',
          data: result,
     });
});
export const videoManagementController = {
     getAllVideos,
     addVideos,
     updateVideos,
     removeVideos,
     statusChange,
     getSingleVideoForAdmin,
     copyVideo,
     // generateUploadUrl,
     saveVideoMetadata,
     uploadThumbnail,
};
