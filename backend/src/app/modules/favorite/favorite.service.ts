import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import QueryBuilder from '../../builder/QueryBuilder';
import { User } from '../user/user.model';
import { Videos } from '../admin/videos/video.model';
import { Favorite } from './favorite.model';

// Toggle like/unlike. Each step touches a single document, which MongoDB already
// writes atomically, so no transaction is needed (transactions fail on a standalone MongoDB).
const likedVideos = async (userId: string, videoId: string) => {
     const removed = await Favorite.findOneAndDelete({ userId, videoId }).lean();
     if (removed) {
          return { isLiked: false };
     }

     await Favorite.create({ userId, videoId });
     return { isLiked: true };
};

const deleteFavoriteVideos = async (userId: string, videoId: string) => {
     const likedVideo = await Favorite.findOne({ userId, videoId });
     if (!likedVideo) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Product not found in favorite');
     }

     const deleteProduct = await Favorite.findByIdAndDelete(likedVideo._id);
     if (!deleteProduct) {
          throw new AppError(StatusCodes.NOT_FOUND, "Favorite  item can't deleted!");
     }
     return deleteProduct;
};

const getAllFavoriteList = async (userId: string, query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(Favorite.find({ userId }).populate('videoId', 'thumbnailUrl title duration type description'), query);
     const favoriteList = await queryBuilder.fields().paginate().modelQuery.exec();

     const meta = await queryBuilder.countTotal();
     return { favoriteList, meta };
};
const getSingleVideoUrl = async (id: string, userId: string) => {
     const result = await Videos.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }

     await User.hasActiveSubscription(userId);

     // if (hasSubscription) {
     //      // If the user has an active subscription or the video is free
     //      const data = {
     //           ...result.toObject(),
     //      };
     //      return data;
     // }
     return result;
};
export const FavoriteVideosServices = {
     likedVideos,
     getAllFavoriteList,
     deleteFavoriteVideos,
     getSingleVideoUrl,
};
