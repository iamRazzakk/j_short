import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../utils/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { ContactService } from './contactUs.service';

const createContact = catchAsync(async (req, res) => {
     const { ...contactData } = req.body;
     const result = await ContactService.createContactToDB(contactData);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Contact created successfully',
          data: result,
     });
});
const getAllContacts = catchAsync(async (req, res) => {
     const result = await ContactService.getAllContactsFromDB(req.query);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Contacts retrieved successfully',
          data: result,
     });
});
const getSingleContact = catchAsync(async (req, res) => {
     const { id } = req.params;
     const result = await ContactService.getSingleContactFromDB(id);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Contacts retrieved successfully',
          data: result,
     });
});
const deleteContact = catchAsync(async (req, res) => {
     const { id } = req.params;
     await ContactService.deleteContactFromDB(id);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Contact deleted successfully',
          data: {},
     });
});
const deleteAllContacts = catchAsync(async (req, res) => {
     await ContactService.deleteAllContactsFromDB();

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'All contacts deleted successfully',
          data: {},
     });
});
const replyToUser = catchAsync(async (req, res) => {
     const { id } = req.params;
     await ContactService.replyToUser(id, req.body);

     sendResponse(res, {
          success: true,
          statusCode: StatusCodes.OK,
          message: 'Reply sent successfully',
          data: {},
     });
});

export const ContactController = {
     createContact,
     getAllContacts,
     getSingleContact,
     deleteContact,
     deleteAllContacts,
     replyToUser,
};
