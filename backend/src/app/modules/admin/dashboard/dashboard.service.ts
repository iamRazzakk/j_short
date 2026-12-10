import { Subscription } from '../../subscription/subscription.model';
import { User } from '../../user/user.model';
import { VideoLibrary } from '../videosManagement/videoManagement.model';

const getRevenue = async () => {
     const result = await Subscription.aggregate([
          {
               $project: {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' },
                    price: 1,
               },
          },
          {
               $group: {
                    _id: { year: '$year', month: '$month' },
                    total: { $sum: '$price' },
               },
          },
          {
               $sort: { '_id.year': 1, '_id.month': 1 },
          },
     ]);

     const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

     const monthlyRevenue = months.map((month) => ({
          month,
          totalRevenue: 0,
     }));

     result.forEach((item) => {
          const monthIndex = item._id.month - 1;
          const monthName = months[monthIndex];
          const monthData = monthlyRevenue.find((m) => m.month === monthName);
          if (monthData) {
               monthData.totalRevenue = item.total;
          }
     });

     return {
          success: true,
          message: 'Total revenue analysis retrieved successfully',
          data: monthlyRevenue,
     };
};
const getStatistics = async () => {
     const totalVideos = await VideoLibrary.countDocuments();
     const totalEarn = await Subscription.aggregate([
          {
               $group: {
                    _id: null,
                    total: { $sum: '$price' },
               },
          },
     ]);
     const totalUsers = await User.countDocuments({ role: 'USER' });
     const totalSubscriptionsSell = await Subscription.countDocuments();
     return {
          totalVideos,
          totalEarn: totalEarn[0]?.total || 0,
          totalUsers,
          totalSubscriptionsSell,
     };
};
const getResentUsers = async () => {
     const result = await User.find({ role: 'USER' }).sort({ createdAt: -1 }).limit(5).select('name email createdAt phone isSubscribed packageName status');
     return result;
};
export const DashboardService = { getRevenue, getStatistics, getResentUsers };
