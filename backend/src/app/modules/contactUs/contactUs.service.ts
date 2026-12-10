import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import { EmailQueueHelper } from '../../../helpers/bullMQ/bullHelper';
import QueryBuilder from '../../builder/QueryBuilder';
import { TContact } from './contactUs.interface';
import { Contact } from './contactUs.model';
import { User } from '../user/user.model';
import { USER_ROLES } from '../../../enums/user';
import { MetaCapiHelper } from '../../../helpers/metaCapi/metaCapi.helper';

const createContactToDB = async (contactData: TContact) => {
     const result = await Contact.create(contactData);
     if (!result) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create contact');
     }

     const isAdmin = await User.findOne({ role: USER_ROLES.SUPER_ADMIN }).select('email');

     if (!isAdmin) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create contact');
     }

     await EmailQueueHelper.contactEmail({
          email: result.email,
          name: result.name,
          subject: result.subject,
          message: result.message,
     });

     // Meta CAPI: Track Lead event asynchronously
     MetaCapiHelper.trackLead(
          {
               email: result.email,
               name: result.name,
          },
          {
               content_name: result.subject || 'Contact Inquiry',
          },
          {
               eventId: `lead_${result._id.toString()}`,
          },
     ).catch(() => {});

     return result;
};
const getAllContactsFromDB = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(Contact.find({}), query);
     const contacts = await queryBuilder.paginate().fields().paginate().search(['name']).modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return {
          contacts,
          meta,
     };
};
const getSingleContactFromDB = async (id: string) => {
     const result = await Contact.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Contact not found');
     }
     return result;
};
const deleteContactFromDB = async (id: string) => {
     const result = await Contact.findByIdAndDelete(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Contact not found');
     }
     return result;
};
const deleteAllContactsFromDB = async () => {
     await Contact.deleteMany({});
};
const replyToUser = async (id: string, payload: { reply?: string }) => {
     const message = await Contact.findByIdAndUpdate(
          id,
          {
               status: 'resolved',
               isReply: true,
               ...(payload.reply && { reply: payload.reply }),
          },
          { new: true, lean: true },
     );

     if (!message) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Help not found');
     }
     // Prepare email data
     await EmailQueueHelper.contactReply({
          email: message.email,
          reply: message.reply || '',
          subject: message.subject || 'Contact Us Reply',
          name: message.name || 'User',
     });

     return message;
};
export const ContactService = {
     createContactToDB,
     getAllContactsFromDB,
     getSingleContactFromDB,
     deleteContactFromDB,
     deleteAllContactsFromDB,
     replyToUser,
};
