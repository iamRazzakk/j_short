import { StatusCodes } from 'http-status-codes';
import AppError from '../../../../errors/AppError';
import QueryBuilder from '../../../builder/QueryBuilder';
import { Quotation } from './quotationManagement.model';
import { IQuotation } from './quotationManagement.interface';
import moment from 'moment-timezone';

const createQuotation = async (payload: { quotation: string }) => {
     const lastQuotation = await Quotation.findOne().sort({ priority: -1 });
     const priority = lastQuotation ? lastQuotation.priority + 1 : 1;

     const newQuotation = new Quotation({
          quotation: payload.quotation,
          priority: priority,
     });

     return await newQuotation.save();
};

const getQuotationFromDb = async (timezone: string = 'Asia/Dhaka') => {
     const userDate = moment().tz(timezone).format('YYYY-MM-DD');

     const activeQuotation = await Quotation.findOne({ currentDate: userDate });

     if (activeQuotation) {
          return {
               quotation: activeQuotation,
               message: 'Quotation for today',
          };
     }

     let nextQuotation = await Quotation.findOne({
          currentDate: { $exists: false },
     }).sort({ priority: -1 });
     if (!nextQuotation) {
          await Quotation.updateMany({}, { $unset: { currentDate: '' } });

          nextQuotation = await Quotation.findOne({
               currentDate: { $exists: false },
          }).sort({ priority: -1 });

          if (!nextQuotation) {
               return {
                    quotation: null,
                    message: 'Please add quotations first',
               };
          }
     }

     const updatedQuotation = await Quotation.findByIdAndUpdate(nextQuotation._id, { currentDate: userDate }, { new: true });

     return {
          quotation: updatedQuotation,
          message: 'New quotation for today',
     };
};
const getQuotationFromDb2 = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(Quotation.find(), query);
     const result = await queryBuilder.filter().sort().paginate().fields().modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return {
          result,
          meta,
     };
};

const getSingleQuotation = async (id: string) => {
     const result = await Quotation.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Quotation not found!');
     }
     return result;
};

const updateQuotationFromDb = async (id: string, payload: Partial<IQuotation>) => {
     const quotation = await Quotation.findById(id);
     if (!quotation) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Quotation not found!');
     }
     const updateQuotation = await Quotation.findByIdAndUpdate(
          id,
          {
               ...payload,
          },
          { new: true },
     );
     if (!updateQuotation) {
          throw new AppError(StatusCodes.FORBIDDEN, 'Faild to update quotation');
     }
     return updateQuotation;
};

const deleteQuotationFromDb = async (id: string) => {
     const quotation = await Quotation.findById(id);
     if (!quotation) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Quotation not found!');
     }
     const deleteQuotation = await Quotation.findByIdAndDelete(id);
     if (!deleteQuotation) {
          throw new AppError(StatusCodes.FORBIDDEN, 'Faild to delete quotation');
     }
     return deleteQuotation;
};

export const quotationManagementService = {
     createQuotation,
     getQuotationFromDb,
     getSingleQuotation,
     updateQuotationFromDb,
     deleteQuotationFromDb,
     getQuotationFromDb2,
};
