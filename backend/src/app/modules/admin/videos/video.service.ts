import { StatusCodes } from 'http-status-codes';
import AppError from '../../../../errors/AppError';
import QueryBuilder from '../../../builder/QueryBuilder';
import { User } from '../../user/user.model';
import { Videos } from './video.model';
import mongoose from 'mongoose';
import { checkNextVideoUnlock } from '../../../../helpers/checkNExtVideoUnlock';
import { Favorite } from '../../favorite/favorite.model';
import { IVideos } from './video.interface';
import { SubCategory } from '../../subCategorys/subCategory.model';
import { Category } from '../../category/category.model';
import { VideoComment } from '../../vidoeComments/vidoeComments.model';
import { errorLogger } from '../../../../shared/logger';

// "1:30 Min" → 90 seconds
const parseDurationToSeconds = (duration: string): number => {
     if (!duration) return 0;
     const clean = duration.replace(/\s*min\s*/gi, '').trim();
     const minMatch = clean.match(/^(\d+):(\d+)$/);
     if (minMatch) {
          return parseInt(minMatch[1], 10) * 60 + parseInt(minMatch[2], 10);
     }
     const numberMatch = clean.match(/^(\d+)$/);
     if (numberMatch) {
          return parseInt(numberMatch[1], 10) * 60;
     }

     return 0;
};
const formatSecondsToDisplay = (totalSeconds: number): string => {
     if (!totalSeconds || totalSeconds <= 0) return '0';
     const totalMinutes = Math.floor(totalSeconds / 60);
     return `${totalMinutes}`;
};
const getFevVideosOrNot = async (videoId: string, userId: string) => {
     const favorite = await Favorite.findOne({ videoId, userId });
     return favorite ? true : false;
};
const getVideosByCourse = async (id: string, query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(Videos.find({ subCategoryId: id }).populate('categoryId', 'name').populate('subCategoryId', 'name'), query);
     const videos = await queryBuilder.fields().filter().paginate().search([]).sort().modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return {
          videos,
          meta,
     };
};

const markVideoAsCompleted = async (userId: string, videoId: string) => {
     try {
          const user = await User.findById(userId);
          if (!user) {
               throw new AppError(StatusCodes.NOT_FOUND, 'User not found');
          }

          const videoObjectId = new mongoose.Types.ObjectId(videoId);

          const isAlreadyCompleted = user.completedSessions.some((sessionId) => sessionId.toString() === videoId.toString());

          if (!isAlreadyCompleted) {
               const currentVideo = await Videos.findById(videoId);
               if (!currentVideo) {
                    throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
               }
               const updatedUser = await User.findByIdAndUpdate(
                    user._id,
                    [
                         {
                              $set: {
                                   completedSessions: {
                                        $cond: [{ $in: [videoObjectId, '$completedSessions'] }, '$completedSessions', { $concatArrays: ['$completedSessions', [videoObjectId]] }],
                                   },
                              },
                         },
                         {
                              $set: {
                                   milestones: {
                                        $add: [
                                             1,
                                             {
                                                  $floor: {
                                                       $divide: [
                                                            {
                                                                 $size: {
                                                                      $cond: [
                                                                           { $in: [videoObjectId, '$completedSessions'] },
                                                                           '$completedSessions',
                                                                           { $concatArrays: ['$completedSessions', [videoObjectId]] },
                                                                      ],
                                                                 },
                                                            },
                                                            5,
                                                       ],
                                                  },
                                             },
                                        ],
                                   },
                              },
                         },
                    ],
                    { new: true },
               );

               if (!updatedUser) {
                    throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to mark video as completed');
               }

               const io = (global as any).io;
               if (io) {
                    io.emit(`markVideoAsCompleted::${userId}`, {
                         event: 'VIDEO_COMPLETED',
                         status: 'completed',
                         milestones: updatedUser.milestones,
                    });
               }

               return {
                    success: true,
                    message: 'Video marked as completed and Milestone updated',
                    completedSessions: updatedUser.completedSessions,
                    milestones: updatedUser.milestones,
               };
          } else {
               return {
                    success: true,
                    message: 'Video already completed',
                    completedSessions: user.completedSessions,
                    milestones: user.milestones || 0,
               };
          }
     } catch (error) {
          errorLogger.error('Error marking video as completed:', error);
          throw error;
     }
};
const deleteVideo = async (id: string) => {
     const result = await Videos.findByIdAndDelete(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     if (result.categoryId) {
          // Update challenge video count
          await Category.findByIdAndUpdate(result.categoryId, {
               $inc: { videoCount: -1 },
          });
     }
     if (result.subCategoryId) {
          // Update subcategory video count
          await SubCategory.findByIdAndUpdate(result.subCategoryId, {
               $inc: { videoCount: -1 },
          });
     }

     if (result) {
          await VideoComment.deleteMany({ videoId: id });
     }

     return result;
};
const getSingleVideoFromDb = async (id: string, userId: string) => {
     const result = await Videos.findById(id).populate('categoryId', 'name').populate('subCategoryId', 'name');
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }

     const hasSubscription = await User.hasActiveSubscription(userId);
     const isFavorite = await getFevVideosOrNot(id, userId);
     if (hasSubscription) {
          // If the user has an active subscription or the video is free
          const data = {
               ...result.toObject(),
               isFavorite,
          };
          return data;
     }

     // If the user doesn't have a subscription and the video is paid
     throw new AppError(StatusCodes.FORBIDDEN, 'You do not have access');
};
const updateVideoStatus = async (id: string, status: string) => {
     const result = await Videos.findByIdAndUpdate(
          id,
          { status },
          {
               new: true,
               runValidators: true,
          },
     );
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     return result;
};
const getSingleVideoForAdmin = async (id: string) => {
     const result = await Videos.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     return result;
};

const updateVideo = async (id: string, payload: Partial<IVideos>) => {
     const result = await Videos.findByIdAndUpdate(id, payload, {
          new: true,
          runValidators: true,
     });
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     return result;
};
const shuffleVideoSerial = async (videoOrder: Array<{ _id: string; serial: number }>) => {
     if (!videoOrder || !Array.isArray(videoOrder) || videoOrder.length === 0) {
          return;
     }
     const updatePromises = videoOrder.map((item) => Videos.findByIdAndUpdate(item._id, { serial: item.serial }, { new: true }));

     const result = await Promise.all(updatePromises);
     return result;
};

export const VideoService = {
     getVideosByCourse,
     markVideoAsCompleted,
     deleteVideo,
     getSingleVideoFromDb,
     updateVideoStatus,
     getSingleVideoForAdmin,
     updateVideo,
     shuffleVideoSerial,
};
