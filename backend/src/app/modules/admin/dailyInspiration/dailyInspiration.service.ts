
import { StatusCodes } from 'http-status-codes';
import AppError from '../../../../errors/AppError';
import QueryBuilder from '../../../builder/QueryBuilder';
import { DailyInspiration } from './dailyInspiration.model';
import { IDailyInspiration, VideoIdInput } from './dailyInspiration.interface';
import mongoose from 'mongoose';
import { IVideos } from '../videos/video.interface';
import { VideoLibrary } from '../videosManagement/videoManagement.model';
import moment from 'moment-timezone';

const shuffleVideoSerial = async (videoOrder: Array<{ _id: string; serial: number }>) => {
     if (!videoOrder || !Array.isArray(videoOrder) || videoOrder.length === 0) {
          return;
     }
     const updatePromises = videoOrder.map((item) => DailyInspiration.findByIdAndUpdate(item._id, { serial: item.serial }, { new: true }));

     const result = await Promise.all(updatePromises);
     return result;
};

const copyDailyInspirationVideo = async (videoIds: VideoIdInput, publishAt?: string) => {
     try {
          const videoIdArray: (string | mongoose.Types.ObjectId)[] = Array.isArray(videoIds) ? videoIds : [videoIds];

          if (videoIdArray.length === 0) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'No video IDs provided');
          }

          const batchSize: number = 15;
          const results_data: IDailyInspiration[] = [];

          for (let i = 0; i < videoIdArray.length; i += batchSize) {
               const batch = videoIdArray.slice(i, i + batchSize);

               const videosPromises: Promise<IVideos | null>[] = batch.map((videoId: string | mongoose.Types.ObjectId) => VideoLibrary.findById(videoId));
               const videos: (IVideos | null)[] = await Promise.all(videosPromises);

               const newDailyInspirationData: IDailyInspiration[] = [];
               const validVideos: (string | mongoose.Types.ObjectId)[] = [];

               videos.forEach((video: IVideos | null, index: number) => {
                    if (video) {
                         // Build new daily inspiration object
                         const newDailyInspirationVideoData: any = {
                              title: video.title,
                              duration: video.duration,
                              equipment: video.equipment,
                              thumbnailUrl: video.thumbnailUrl,
                              libraryId: video.libraryId,
                              videoId: video.videoId,
                              videoUrl: video.videoUrl,
                              description: video.description,
                              publishAt: publishAt ? new Date(publishAt) : new Date(),
                              status: 'active',
                         };

                         newDailyInspirationData.push(newDailyInspirationVideoData);
                         validVideos.push(batch[index]);
                    }
               });

               if (newDailyInspirationData.length > 0) {
                    try {
                         const savedDailyInspirationVideos: IDailyInspiration[] = await DailyInspiration.insertMany(newDailyInspirationData, { ordered: false });

                         results_data.push(...savedDailyInspirationVideos);
                    } catch {
                         throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to create daily inspiration post(s)');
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
          // Re-throw AppError instances
          if (error instanceof AppError) {
               throw error;
          }

          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to create daily inspiration post(s)');
     }
};


const getAllPost = async (timezone: string = 'Asia/Dhaka') => {
     const result = await DailyInspiration.find({ status: 'active' }).sort({ serial: 1 });

     if (!result || result.length === 0) {
          return [];
     }

     const userDate = moment().tz(timezone).format('YYYY-MM-DD');
     const totalVideos = result.length;

     const referenceDate = moment.tz('2023-01-01', timezone);
     const currentDate = moment.tz(userDate, timezone);

     const daysSinceReference = currentDate.diff(referenceDate, 'days');
     const currentDayIndex = daysSinceReference % totalVideos;

     return [result[currentDayIndex]];
};
const getPost = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(DailyInspiration.find({}), query);

     const result = await queryBuilder.fields().sort().paginate().filter().search(['title', 'category', 'subCategory']).modelQuery; // Final query model

     const meta = await queryBuilder.countTotal();
     return { result, meta };
};

const getPostContentLatest = async (id: string) => {
     const result = await DailyInspiration.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'create post not found');
     }
     const data = {
          ...result.toObject(),
     };
     return data;
};

const getSinglePost = async (id: string) => {
     const result = await DailyInspiration.findById(id);

     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'create post not found');
     }
     const data = {
          ...result.toObject(),
     };

     return data;
};

const updatePost = async (id: string, payload: Partial<IDailyInspiration>) => {
     const isExistVideo = await DailyInspiration.findById(id);
     if (!isExistVideo) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     const result = await DailyInspiration.findByIdAndUpdate(id, payload, {
          new: true,
     });
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'create post not found');
     }
     return result;
};


const deletePost = async (id: string) => {
     const result = await DailyInspiration.findByIdAndDelete(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'create post not found');
     }
     return result;
};

export const DailyInspirationService = { copyDailyInspirationVideo, getAllPost, getPostContentLatest, getSinglePost, updatePost, deletePost, getPost, shuffleVideoSerial };
