import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { TodayVideoService } from './today.service';

const getTodayVideo = catchAsync(async (req, res) => {
     const { id: userId } = req.user as { id: string };
     const { timezone } = req.query;

     console.log(userId, 'userId');
     const result = await TodayVideoService.getTodayRandomVideo(userId, timezone as string);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Today video retrieved successfully',
          data: result,
     });
});

const getSingleTodayVideo = catchAsync(async (req, res) => {
     const { id: userId } = req.user as { id: string };
     const { id } = req.params;
     const result = await TodayVideoService.getSingleVideoFromDb(id, userId);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Today video retrieved successfully',
          data: result,
     });
});

const getTodayPlaylist = catchAsync(async (req, res) => {
     const result = await TodayVideoService.getTodayPlaylist(req.query);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Today playlist retrieved successfully',
          data: result,
     });
});

const addVideosToPlaylist = catchAsync(async (req, res) => {
     const result = await TodayVideoService.addVideosToPlaylist(req.body);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.CREATED,
          message: 'Videos added to playlist successfully',
          data: result,
     });
});

const removeVideoFromPlaylist = catchAsync(async (req, res) => {
     const { id } = req.params;
     const result = await TodayVideoService.removeVideoFromPlaylist(id);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Video removed from playlist successfully',
          data: result,
     });
});

const updatePlaylistOrder = catchAsync(async (req, res) => {
     const { videoIds } = req.body;
     const result = await TodayVideoService.updatePlaylistOrder(videoIds);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Playlist order updated successfully',
          data: result,
     });
});

export const TodayVideoController = {
     getTodayVideo,
     getSingleTodayVideo,
     getTodayPlaylist,
     addVideosToPlaylist,
     removeVideoFromPlaylist,
     updatePlaylistOrder,
};
