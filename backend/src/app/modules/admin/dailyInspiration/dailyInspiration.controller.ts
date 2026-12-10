import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../../shared/catchAsync';
import sendResponse from '../../../../shared/sendResponse';
import { DailyInspirationService } from './dailyInspiration.service';


const createPostForSchedule = catchAsync(async (req, res) => {
     const { videoIds, publishAt } = req.body;
     const result = await DailyInspirationService.copyDailyInspirationVideo(videoIds, publishAt);
     sendResponse(res, {
          statusCode: StatusCodes.CREATED,
          success: true,
          message: 'Post copied successfully',
          data: result,
     });
});

const getAllCreatePost = catchAsync(async (req, res) => {
     const { timezone } = req.query;
     const result = await DailyInspirationService.getAllPost(timezone as string);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Post retrieved successfully',
          data: result[0],
     });
});
const getAllCreatePostForAdmin = catchAsync(async (req, res) => {
     const result = await DailyInspirationService.getPost(req.query);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Post retrieved successfully',
          data: result.result,
          pagination: result.meta,
     });
});

const singlePost = catchAsync(async (req, res) => {
     const result = await DailyInspirationService.getSinglePost(req.params.id);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Post retrieved successfully',
          data: result,
     });
});


const updatePost = catchAsync(async (req, res) => {
     const result = await DailyInspirationService.updatePost(req.params.id, req.body);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Post updated successfully',
          data: result,
     });
});

const deletePost = catchAsync(async (req, res) => {
     const result = await DailyInspirationService.deletePost(req.params.id);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Post deleted successfully',
          data: result,
     });
});
const getPost = catchAsync(async (req, res) => {
     const result = await DailyInspirationService.deletePost(req.params.id);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Post retrieved successfully',
          data: result,
     });
});
const shuffleVideoSerial = catchAsync(async (req, res) => {
     const result = await DailyInspirationService.shuffleVideoSerial(req.body);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Video serial shuffled successfully',
          data: result,
     });
});

export const DailyInspirationController = { getAllCreatePost, singlePost, updatePost, deletePost, getPost, getAllCreatePostForAdmin, createPostForSchedule, shuffleVideoSerial };
