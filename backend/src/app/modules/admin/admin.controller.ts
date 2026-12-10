import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { AdminService } from './admin.service';

const createAdmin = catchAsync(async (req, res) => {
     const payload = req.body;
     const result = await AdminService.createAdminToDB(payload);

     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Admin created successfully',
          data: result,
     });
});

const deleteAdmin = catchAsync(async (req, res) => {
     const payload = req.params.id;
     const result = await AdminService.deleteAdminFromDB(payload);

     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Admin deleted successfully',
          data: result,
     });
});

const getAdmin = catchAsync(async (req, res) => {
     const result = await AdminService.getAdminFromDB();
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Admin retrieved successfully',
          data: result,
     });
});
const toggleIsShown = catchAsync(async (req, res) => {
     const result = await AdminService.toggleIsShown();
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Updated isShown successfully',
          data: result,
     });
});
const toggleIsLeaderboardShown = catchAsync(async (req, res) => {
     const result = await AdminService.toggleIsLeaderboardShown();
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Updated isLeaderboardShown successfully',
          data: result,
     });
});
const updateGreeting = catchAsync(async (req, res) => {
     const payload = req.body;
     const result = await AdminService.updateGreeting(payload);

     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Updated greeting successfully',
          data: result,
     });
});

const getAdminPreference = catchAsync(async (req, res) => {
     const result = await AdminService.getAdminPreference();
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Preference retrieved successfully',
          data: result,
     });
});
const getGetting = catchAsync(async (req, res) => {
     const result = await AdminService.getGetting();
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'Getting retrieved successfully',
          data: result,
     });
});
const getIsShown = catchAsync(async (req, res) => {
     const result = await AdminService.getIsShown();
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'IsShown retrieved successfully',
          data: result,
     });
});
const getIsLeaderboardShown = catchAsync(async (req, res) => {
     const result = await AdminService.getIsLeaderboardShown();
     sendResponse(res, {
          statusCode: StatusCodes.OK,
          success: true,
          message: 'IsLeaderboardShown retrieved successfully',
          data: result,
     });
});
export const AdminController = {
     deleteAdmin,
     createAdmin,
     getAdmin,
     toggleIsShown,
     updateGreeting,
     getAdminPreference,
     getGetting,
     getIsShown,
     getIsLeaderboardShown,
     toggleIsLeaderboardShown,
};
