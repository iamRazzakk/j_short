import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../../shared/catchAsync';
import sendResponse from '../../../../shared/sendResponse';
import { quotationManagementService } from './quotationManagement.service';

// get all the user
const createQuotation = catchAsync(async (req, res) => {
     const result = await quotationManagementService.createQuotation(req.body);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.CREATED,
          message: 'Quotation created successful',
          data: result,
     });
});
// get single user
const getAllQuotation = catchAsync(async (req, res) => {
     const { timezone } = req.query;
     const result = await quotationManagementService.getQuotationFromDb(timezone as string);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Quotation retrieved successful',
          data: result,
     });
});
const getAllQuotationforDasgboard = catchAsync(async (req, res) => {
     const result = await quotationManagementService.getQuotationFromDb2(req.query);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Quotation retrieved successful',
          data: result.result,
          pagination: result.meta,
     });
});
// update status
const getByIdQuotation = catchAsync(async (req, res) => {
     const result = await quotationManagementService.getSingleQuotation(req.params.id);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Quotation retrieved successful',
          data: result,
     });
});
// update quotation
const updateQuotation = catchAsync(async (req, res) => {
     const data = req.body;
     const result = await quotationManagementService.updateQuotationFromDb(req.params.id, data);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Quotation updated successful',
          data: result,
     });
});

// delete status
const deleteQuotation = catchAsync(async (req, res) => {
     const result = await quotationManagementService.deleteQuotationFromDb(req.params.id);
     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Quotation deleted successfully',
          data: result,
     });
});

export const QuotationManagementController = {
     createQuotation,
     getAllQuotation,
     getByIdQuotation,
     updateQuotation,
     deleteQuotation,
     getAllQuotationforDasgboard,
};
