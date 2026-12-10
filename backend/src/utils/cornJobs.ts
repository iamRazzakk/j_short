import cron from 'node-cron';
import { User } from '../app/modules/user/user.model';
import { ScheduledNotification } from '../app/modules/scheduledNotification/scheduledNotification.model';
import { NotificationStatus } from '../app/modules/scheduledNotification/scheduledNotification.interface';
import { USER_ROLES } from '../enums/user';
import { DailyInspiration } from '../app/modules/admin/dailyInspiration/dailyInspiration.model';
import { CreatePost } from '../app/modules/admin/createPost/createPost.model';
import { ChallengeVideo } from '../app/modules/admin/challenges/challenges.model';
import { errorLogger, logger } from '../shared/logger';
import colors from 'colors';
import { NotificationQueueHelper } from '../helpers/bullMQ/bullHelper';

// ====== UTILITY FUNCTIONS ======
const getTrialStatistics = async () => {
     const now = new Date();
     const tomorrow = new Date();
     tomorrow.setDate(tomorrow.getDate() + 1);
     const threeDaysFromNow = new Date();
     threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

     const stats = await Promise.all([
          User.countDocuments({ isFreeTrial: true, hasAccess: true }),
          User.countDocuments({ isFreeTrial: true, trialExpireAt: { $lt: tomorrow, $gte: now } }),
          User.countDocuments({ isFreeTrial: true, trialExpireAt: { $lt: threeDaysFromNow, $gte: now } }),
          User.countDocuments({ isFreeTrial: false, hasAccess: false, trialExpiredAt: { $exists: true } }),
     ]);

     return {
          activeTrial: stats[0],
          expiringTomorrow: stats[1],
          expiringIn3Days: stats[2],
          expired: stats[3],
     };
};

// ====== SCHEDULED NOTIFICATION SENDER ======
const startNotificationScheduler = () => {
     cron.schedule('* * * * *', async () => {
          const now = new Date();

          const pendingNotifications = await ScheduledNotification.find({
               status: 'PENDING',
               sendAt: { $lte: now },
          });

          for (const scheduledNotification of pendingNotifications) {
               // ✅ ATOMIC: status PENDING -> PROCESSING, skip if already changed
               const locked = await ScheduledNotification.findOneAndUpdate({ _id: scheduledNotification._id, status: 'PENDING' }, { $set: { status: 'PROCESSING' } }, { new: false });

               if (!locked) {
                    logger.info(`⚠️ Notification ${scheduledNotification._id} already being processed`);
                    continue;
               }

               try {
                    if (scheduledNotification.receiver && scheduledNotification.isIndividual) {
                         await NotificationQueueHelper.sendNotification(scheduledNotification.receiver.toString(), scheduledNotification.message, scheduledNotification.title, 'SYSTEM');
                    } else {
                         const users = await User.find({ role: USER_ROLES.USER });
                         if (users && users.length > 0) {
                              const userIds = users.map((user) => user._id.toString());
                              await NotificationQueueHelper.sendBulkNotifications(userIds, scheduledNotification.title, scheduledNotification.message, 'SYSTEM');
                         }
                    }

                    // ✅ Mark SENT after success
                    await ScheduledNotification.findByIdAndUpdate(scheduledNotification._id, {
                         $set: { status: NotificationStatus.SENT, sentAt: new Date() },
                    });
               } catch (error) {
                    errorLogger.error('Error sending scheduled notification:', error);
                    await ScheduledNotification.findByIdAndUpdate(scheduledNotification._id, {
                         $set: { status: NotificationStatus.FAILED },
                    });
               }
          }
     });
};

// ====== DAILY INSPIRATION SCHEDULER ======
const scheduleDailyInspiration = () => {
     cron.schedule('* * * * *', async () => {
          const now = new Date();

          const pendingDailyInspiration = await DailyInspiration.find({
               status: 'inactive',
               publishAt: { $lte: now },
          });

          for (const dailyInspiration of pendingDailyInspiration) {
               // ✅ ATOMIC: only activate if still inactive
               const locked = await DailyInspiration.findOneAndUpdate({ _id: dailyInspiration._id, status: 'inactive' }, { $set: { status: 'active' } }, { new: false });

               if (!locked) {
                    logger.info(`⚠️ Inspiration ${dailyInspiration._id} already activated`);
                    continue;
               }

               try {
                    // Deactivate all others
                    await DailyInspiration.updateMany({ status: 'active', _id: { $ne: dailyInspiration._id } }, { $set: { status: 'inactive' } });

                    const users = await User.find({ role: USER_ROLES.USER }, '_id');
                    const userIds = users.map((u) => u._id.toString());

                    if (userIds.length > 0) {
                         await NotificationQueueHelper.sendBulkNotifications(
                              userIds,
                              '✨ Daily Inspiration',
                              dailyInspiration.title ? `Today's inspiration: ${dailyInspiration.title}` : "Today's daily inspiration is now available. Check it out!",
                              'SYSTEM',
                         );
                    }

                    logger.info(`✨ Daily inspiration activated & notified ${userIds.length} users:`, dailyInspiration._id);
               } catch (error) {
                    errorLogger.error('Error sending daily inspiration notification:', error);
               }
          }
     });
};

// ====== DAILY POST SCHEDULER ======
const scheduleDailyPost = () => {
     cron.schedule('* * * * *', async () => {
          const now = new Date();

          const pendingPost = await CreatePost.find({
               status: 'inactive',
               publishAt: { $lte: now },
          });

          for (const createPost of pendingPost) {
               // ✅ ATOMIC: only activate if still inactive
               const locked = await CreatePost.findOneAndUpdate({ _id: createPost._id, status: 'inactive' }, { $set: { status: 'active' } }, { new: false });

               if (!locked) {
                    logger.info(`⚠️ Post ${createPost._id} already activated`);
                    continue;
               }

               try {
                    await CreatePost.updateMany({ status: 'active', _id: { $ne: createPost._id } }, { $set: { status: 'inactive' } });

                    const users = await User.find({ role: USER_ROLES.USER }, '_id');
                    const userIds = users.map((u) => u._id.toString());

                    if (userIds.length > 0) {
                         await NotificationQueueHelper.sendBulkNotifications(
                              userIds,
                              '📢 New Post Available',
                              createPost.title ? `New post just published: ${createPost.title}` : 'A new post has just been published. Check it out!',
                              'SYSTEM',
                         );
                    }

                    logger.info(`📢 Daily post activated & notified ${userIds.length} users:`, createPost._id);
               } catch (error) {
                    errorLogger.error('Error sending daily post notification:', error);
               }
          }
     });
};

// ====== DAILY CHALLENGE SCHEDULER ======
const scheduleDailyChallenge = () => {
     cron.schedule('* * * * *', async () => {
          const now = new Date();

          const pendingChallenges = await ChallengeVideo.find({
               status: 'inactive',
               publishAt: { $lte: now },
          });

          for (const challenge of pendingChallenges) {
               // ✅ ATOMIC: only activate if still inactive
               const locked = await ChallengeVideo.findOneAndUpdate({ _id: challenge._id, status: 'inactive' }, { $set: { status: 'active' } }, { new: false });

               if (!locked) {
                    logger.info(`⚠️ Challenge ${challenge._id} already activated`);
                    continue;
               }

               logger.info(`🏆 Daily challenge activated:`, challenge._id);
          }
     });
};

// ====== MAIN SETUP FUNCTION ======
const setupTrialManagement = () => {
     logger.info(colors.magenta('🚀 Setting up trial management cron jobs...'));
     startNotificationScheduler();
     scheduleDailyInspiration();
     scheduleDailyPost();
     scheduleDailyChallenge();

     logger.info(colors.magenta('✅ All trial management jobs scheduled'));

     getTrialStatistics().then((stats) => {
          logger.info(colors.magenta('📊 Initial Trial Statistics:'), stats);
     });
};

export default setupTrialManagement;
