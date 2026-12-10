import { StatusCodes } from 'http-status-codes';
import { USER_ROLES } from '../../../enums/user';
import AppError from '../../../errors/AppError';
import { errorLogger } from '../../../shared/logger';
import QueryBuilder from '../../builder/QueryBuilder';
import { User } from '../user/user.model';
import { NotificationScheduleType, NotificationStatus, NotificationType, ReferenceModel } from './scheduledNotification.interface';
import { ScheduledNotification } from './scheduledNotification.model';
import { NotificationQueueHelper } from '../../../helpers/bullMQ/bullHelper';

// Updated admin function - stores only ONE scheduled notification
const adminSendNotificationFromDB = async (payload: any) => {
     const { title, message, receiver, sendAt, isScheduled } = payload;
     // Validate required fields
     if (!title || !message) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Title and message are required');
     }

     // Check if sendAt is provided and valid future date
     const hasValidSendAt = sendAt && !isNaN(new Date(sendAt).getTime()) && new Date(sendAt) > new Date();

     if (isScheduled && hasValidSendAt) {
          // Create only ONE scheduled notification
          const notificationData: any = {
               title,
               referenceModel: ReferenceModel.MESSAGE,
               message,
               type: NotificationType.SYSTEM,
               sendAt: new Date(sendAt),
               notificationType: NotificationScheduleType.SCHEDULE,
               status: NotificationStatus.PENDING,
          };

          if (receiver) {
               notificationData.receiver = receiver;
               notificationData.isIndividual = true;
          }

          const notification = new ScheduledNotification(notificationData);
          await notification.save();
     } else if (!isScheduled) {
          // Send instant notification
          const users = await User.find({ role: USER_ROLES.USER });
          if (users && users.length > 0) {
               const userIds = users.map((user) => user._id.toString());
               await NotificationQueueHelper.sendBulkNotifications(userIds, title, message, NotificationType.SYSTEM);
          }
          try {
               const notification = new ScheduledNotification({
                    title,
                    referenceModel: ReferenceModel.MESSAGE,
                    message,
                    type: NotificationType.SYSTEM,
                    notificationType: NotificationScheduleType.INSTANT,
                    status: NotificationStatus.SENT,
               });
               await notification.save();
          } catch (error) {
               errorLogger.error(error);
          }
     }
};
const getAllPushNotification = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(ScheduledNotification.find({ notificationType: { $in: [NotificationScheduleType.INSTANT, NotificationScheduleType.SCHEDULE] } }), query);
     const result = await queryBuilder.fields().filter().paginate().sort().modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return {
          result,
          meta,
     };
};
export const ScheduledNotificationService = {
     adminSendNotificationFromDB,
     getAllPushNotification,
};
