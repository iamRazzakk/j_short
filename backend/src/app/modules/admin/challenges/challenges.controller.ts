import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../../shared/catchAsync';
import sendResponse from '../../../../shared/sendResponse';
import { ChallengeService } from './challenges.service';

const createChallengeVideos = catchAsync(async (req, res) => {
     const result = await ChallengeService.createChallenge(req.body);
     sendResponse(res, {
          statusCode: StatusCodes.CREATED,
          success: true,
          message: 'Challenge created successfully',
          data: result,
     });
});
const createChallengeForSchedule = catchAsync(async (req, res) => {
     const { videoIds, challengeCategoryId, publishAt } = req.body;
     const result = await ChallengeService.copyChallengeVideo(videoIds, challengeCategoryId, publishAt);
     sendResponse(res, {
          statusCode: StatusCodes.CREATED,
          success: true,
          message: 'Post created successfully',
          data: result,
     });
});


const getAllCreateChallenge = catchAsync(async (req, res) => {
     const result = await ChallengeService.getAllChallenge(req.params.id, req.query);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Challenge retrieved successfully',
          data: result.result,
          pagination: result.meta,
     });
});
const getChallenges = catchAsync(async (req, res) => {
     const { id }: any = req.user;
     const result = await ChallengeService.getChallengeRelateVideo(req.params.id, id, req.query);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Challenge retrieved successfully',
          data: result,
     });
});


const singleChallenge = catchAsync(async (req, res) => {
     const result = await ChallengeService.getSingleChallenge(req.params.id);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Challenge retrieved successfully',
          data: result,
     });
});


const updateChallenge = catchAsync(async (req, res) => {
     const result = await ChallengeService.updateChallenge(req.params.id, req.body);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Challenge updated successfully',
          data: result,
     });
});


const deleteChallenge = catchAsync(async (req, res) => {
     const result = await ChallengeService.deleteChallenge(req.params.id);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Challenge deleted successfully',
          data: result,
     });
});
const getChallenge = catchAsync(async (req, res) => {
     const { id }: any = req.user;
     const result = await ChallengeService.getChallengeRelateVideo(req.params.id, id, req.query);
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Challenge retrieved successfully',
          data: result,
     });
});
const markVideoAsCompleted = catchAsync(async (req, res) => {
     const { id }: any = req.user;
     const { videoId } = req.params;
     const result = await ChallengeService.markVideoAsCompleted(id, videoId);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Video mark as complete successfully',
          data: result,
     });
});
const shuffleVideoSerial = catchAsync(async (req, res) => {
     const result = await ChallengeService.shuffleVideoSerial(req.body);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Video serial shuffled successfully',
          data: result,
     });
});

export const ChallengeController = {
     createChallengeVideos,
     getAllCreateChallenge,
     singleChallenge,
     updateChallenge,
     deleteChallenge,
     getChallenge,
     createChallengeForSchedule,
     getChallenges,
     markVideoAsCompleted,
     shuffleVideoSerial,
};
