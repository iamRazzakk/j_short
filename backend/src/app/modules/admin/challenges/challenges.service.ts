// Importing required dependencies
import { StatusCodes } from 'http-status-codes';
import AppError from '../../../../errors/AppError';
import QueryBuilder from '../../../builder/QueryBuilder';
import { BunnyStorageHandeler } from '../../../../helpers/BunnyStorageHandeler';
import { ChallengeVideo } from './challenges.model';
import { IChallenge, IChallengeCategory, VideoIdInput } from './challenges.interface';
import { VideoLibrary } from '../videosManagement/videoManagement.model';
import { ChallengeCategory } from '../challengesCategory/challengesCategory.model';
import { User } from '../../user/user.model';
import mongoose from 'mongoose';
import { IVideoLibrary } from '../videosManagement/videoManagement.interface';
import { errorLogger } from '../../../../shared/logger';

// Function to create a new "create Challenge" entry
const createChallenge = async (payload: IChallenge) => {
     const isExistCategory = await ChallengeCategory.findById(payload.challengeId);
     if (!isExistCategory) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Category not found');
     }
     payload.challengeName = isExistCategory.name;
     const result = await ChallengeVideo.create(payload);
     if (!result) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create create Challenge');
     }
     return result;
};

const copyChallengeVideo = async (videoIds: VideoIdInput, challengeCategoryId: string | mongoose.Types.ObjectId, publishAt?: string) => {
     try {
          const videoIdArray: (string | mongoose.Types.ObjectId)[] = Array.isArray(videoIds) ? videoIds : [videoIds];

          if (videoIdArray.length === 0) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'No video IDs provided');
          }
          const challengeCategory: IChallengeCategory | null = await ChallengeCategory.findById(challengeCategoryId);
          if (!challengeCategory) {
               throw new AppError(StatusCodes.NOT_FOUND, 'Challenge Category not found');
          }
          const batchSize: number = 15;
          const results_data: IChallenge[] = [];

          for (let i = 0; i < videoIdArray.length; i += batchSize) {
               const batch = videoIdArray.slice(i, i + batchSize);
               const videosPromises: Promise<IVideoLibrary | null>[] = batch.map((videoId: string | mongoose.Types.ObjectId) => VideoLibrary.findById(videoId));
               const videos: (IVideoLibrary | null)[] = await Promise.all(videosPromises);
               const newChallengeVideosData: IChallenge[] = [];
               const validVideos: (string | mongoose.Types.ObjectId)[] = [];

               videos.forEach((video: any | null, index: number) => {
                    if (video) {
                         const newChallengeVideoData: any = {
                              title: video.title,
                              challengeId: challengeCategory._id as mongoose.Types.ObjectId,
                              challengeName: challengeCategory.name,
                              duration: video.duration,
                              equipment: video.equipment,
                              thumbnailUrl: video.thumbnailUrl,
                              libraryId: video.libraryId,
                              videoId: video.videoId,
                              videoUrl: video.videoUrl,
                              description: video.description,
                              status: 'inactive',
                              publishAt: publishAt ? new Date(publishAt) : new Date(),
                         };

                         newChallengeVideosData.push(newChallengeVideoData);
                         validVideos.push(batch[index]);
                    }
               });

               if (newChallengeVideosData.length > 0) {
                    try {
                         const savedChallengeVideos: any = await ChallengeVideo.insertMany(newChallengeVideosData, { ordered: false });
                         await ChallengeCategory.findByIdAndUpdate(challengeCategoryId, {
                              $inc: { videoCount: savedChallengeVideos.length },
                         });

                         results_data.push(...savedChallengeVideos);
                    } catch {
                         throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to copy video(s) to challenge');
                    }
               }
               if (i + batchSize < videoIdArray.length) {
                    await new Promise<void>((resolve) => setTimeout(resolve, 50));
               }
          }
          if (!Array.isArray(videoIds) && results_data.length === 1) {
               return results_data[0];
          }

          return results_data;
     } catch (error: any) {
          if (error instanceof AppError) {
               throw error;
          }
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to copy video(s) to challenge');
     }
};

// Function to fetch all "create Challenge" entries, including pagination, filtering, and sorting
const getAllChallenge = async (id: string, query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(ChallengeVideo.find({ challengeId: id }).sort({ serial: 1, _id: 1 }), query);
     const result = await queryBuilder.search(['title', 'category', 'subCategory']).filter().paginate().fields().modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return { result, meta };
};

// Function to get the latest "create Challenge" content by ID
const getChallengeContentLatest = async (id: string) => {
     const result = await ChallengeVideo.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Challenge not found');
     }
     const data = {
          ...result.toObject(),
     };
     return data;
};

// Function to fetch a single "create Challenge" entry by ID
const getSingleChallenge = async (id: string) => {
     const result = await ChallengeVideo.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Challenge not found');
     }

     const data = {
          ...result.toObject(),
     };

     return data;
};

// Function to update an existing "create Challenge" entry by ID
const updateChallenge = async (id: string, payload: Partial<IChallenge>) => {
     const isExistVideo = await ChallengeVideo.findById(id);
     if (!isExistVideo) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     const result = await ChallengeVideo.findByIdAndUpdate(id, payload, {
          new: true,
     });
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Challenge not found');
     }
     return result;
};

// Function to delete a "create Challenge" entry by ID
const deleteChallenge = async (id: string) => {
     const result = await ChallengeVideo.findByIdAndDelete(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Challenge not found');
     }
     if (result.videoUrl) {
          try {
               await BunnyStorageHandeler.deleteFromBunny(result.videoUrl);
               if (result.thumbnailUrl) {
                    await BunnyStorageHandeler.deleteFromBunny(result.thumbnailUrl);
               }
          } catch {
               throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Error deleting video from BunnyCDN');
          }
     }
     await ChallengeCategory.findByIdAndUpdate(result.challengeId, {
          $inc: { videoCount: -1 },
     });
     return result;
};

const ensureMapFormat = (progress: any): Map<string, string> => {
     if (progress instanceof Map) {
          return progress;
     }
     const map = new Map<string, string>();
     if (progress && typeof progress === 'object') {
          Object.entries(progress).forEach(([key, value]) => {
               map.set(key, value as string);
          });
     }
     return map;
};

const getChallengeRelateVideo = async (id: string, userId: string, query: Record<string, unknown>) => {
     const isExistCategory = await ChallengeCategory.findById(id);
     if (!isExistCategory) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Category not found');
     }

     const queryBuilder = new QueryBuilder(ChallengeVideo.find({ challengeId: isExistCategory._id }).sort({ serial: 1, _id: 1 }), query);

     const result = await queryBuilder.fields().filter().paginate().search(['name']).modelQuery.exec();
     const meta = await queryBuilder.countTotal();

     const user = await User.findById(userId);
     if (!user) {
          throw new AppError(StatusCodes.NOT_FOUND, 'User not found');
     }

     const completedVideoIds = user.completedSessions?.map((id: any) => id.toString()) || [];
     const userVideoProgress = ensureMapFormat(user.challengeVideoProgress);
     const allChallengeVideos = await ChallengeVideo.find({ challengeId: isExistCategory._id }).sort({ serial: 1, _id: 1 }).select('_id');
     const allChallengeVideoIds = allChallengeVideos.map((v) => v._id.toString());

     const completedChallengeVideoIds = allChallengeVideoIds.filter((id) => completedVideoIds.includes(id));
     const completedVideosCount = completedChallengeVideoIds.length;
     const allVideosCompleted = allChallengeVideoIds.length > 0 && completedVideosCount === allChallengeVideoIds.length;

     let currentUnlockedIndex = allChallengeVideoIds.findIndex((id) => !completedVideoIds.includes(id));
     if (currentUnlockedIndex === -1) {
          currentUnlockedIndex = allChallengeVideoIds.length > 0 ? allChallengeVideoIds.length - 1 : 0;
     }
     const postsWithStatus = await Promise.all(
          result.map(async (post: any, index: number) => {
               const videoIdString = post._id.toString();
               const isVideoCompleted = completedVideoIds.includes(videoIdString);
               const completionDate = userVideoProgress.get(videoIdString);

               const overallIndex = allChallengeVideoIds.indexOf(videoIdString);
               let isEnabled = false;
               let lockReason = '';

               if (isVideoCompleted) {
                    isEnabled = true;
                    lockReason = '';
               } else if (overallIndex === 0) {
                    isEnabled = true;
                    lockReason = '';
               } else if (overallIndex > 0) {
                    const previousVideoId = allChallengeVideoIds[overallIndex - 1];
                    const isPreviousCompleted = completedVideoIds.includes(previousVideoId);

                    if (isPreviousCompleted) {
                         isEnabled = true;
                         lockReason = '';
                    } else {
                         isEnabled = false;
                         lockReason = 'Complete previous videos first';
                    }
               } else {
                    isEnabled = false;
                    lockReason = 'Video not found in challenge';
               }

               return {
                    ...post.toObject(),
                    isVideoCompleted,
                    isEnabled,
                    lockReason,
                    completionDate: completionDate || null,
                    canReplay: isVideoCompleted,
                    thumbnailUrl: post.thumbnailUrl || post.thumbnail || null,
               };
          }),
     );

     const nextVideoAvailable = allChallengeVideoIds.some((id) => !completedVideoIds.includes(id));

     return {
          result: postsWithStatus,
          meta,
          categoryInfo: {
               ...isExistCategory.toObject(),
               image: isExistCategory.image || null,
          },
          userProgress: {
               totalVideos: allChallengeVideoIds.length,
               completedVideos: completedVideosCount,
               currentUnlockedIndex,
               allCompleted: allVideosCompleted,
               nextVideoAvailable,
               challengeStatus: allVideosCompleted ? 'completed' : 'in_progress',
          },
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
               const currentVideo = await ChallengeVideo.findById(videoId);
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
                    throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to update milestone');
               }

               // Socket emit for real-time UI update
               const io = (global as any).io;
               if (io) {
                    io.to(`user:${userId}`).emit(`markVideoAsCompleted::${userId}`, {
                         event: 'VIDEO_COMPLETED',
                         status: 'completed',
                         milestones: updatedUser.milestones,
                    });
               }

               // --- Next Video Unlock Logic (Same as before) ---
               const allChallengeVideos = await ChallengeVideo.find({
                    challengeId: currentVideo.challengeId,
               }).sort({ order: 1, serial: 1 });

               const currentVideoIndex = allChallengeVideos.findIndex((video) => video._id.toString() === videoId);
               let nextVideoInfo: any = { nextVideoUnlocked: false, reason: 'No next video' };

               if (currentVideoIndex !== -1 && currentVideoIndex < allChallengeVideos.length - 1) {
                    const nextVideo = allChallengeVideos[currentVideoIndex + 1];
                    nextVideoInfo = {
                         nextVideoUnlocked: true,
                         nextVideo: { id: nextVideo._id, name: nextVideo.title },
                         reason: 'Next video in challenge unlocked',
                    };
               } else if (currentVideoIndex === allChallengeVideos.length - 1) {
                    nextVideoInfo = {
                         nextVideoUnlocked: true,
                         nextVideo: { id: allChallengeVideos[0]._id, name: allChallengeVideos[0].title },
                         reason: 'Challenge completed - cycling back to first video',
                    };
               }

               return {
                    success: true,
                    message: 'Video completed and Milestone updated!',
                    completedSessions: updatedUser.completedSessions,
                    milestones: updatedUser.milestones,
                    nextVideoInfo: nextVideoInfo,
               };
          } else {
               return {
                    success: true,
                    message: 'Video already completed',
                    completedSessions: user.completedSessions,
                    milestones: user.milestones || 0,
                    nextVideoInfo: { nextVideoUnlocked: false, reason: 'Already completed' },
               };
          }
     } catch (error) {
          errorLogger.error('Error marking video as completed:', error);
          throw error;
     }
};

const shuffleVideoSerial = async (videoOrder: Array<{ _id: string; serial: number }>) => {
     if (!videoOrder || !Array.isArray(videoOrder) || videoOrder.length === 0) {
          return;
     }
     const updatePromises = videoOrder.map((item) => ChallengeVideo.findByIdAndUpdate(item._id, { serial: item.serial }, { new: true }));
     const result = await Promise.all(updatePromises);
     return result;
};

export const ChallengeService = {
     createChallenge,
     getAllChallenge,
     getChallengeContentLatest,
     getSingleChallenge,
     updateChallenge,
     deleteChallenge,
     // getChallenge,
     copyChallengeVideo,
     getChallengeRelateVideo,
     markVideoAsCompleted,
     shuffleVideoSerial,
};
