import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import { User } from '../user/user.model';
import { Favorite } from '../favorite/favorite.model';
import { DailyVideo, TodayPlaylist } from './today.model';
import moment from 'moment-timezone';
import QueryBuilder from '../../builder/QueryBuilder';
import { VideoLibrary } from '../admin/videosManagement/videoManagement.model';

const getFevVideosOrNot = async (videoId: string, userId: string) => {
     const favorite = await Favorite.findOne({ videoId, userId });
     return favorite ? true : false;
};

const getTodayRandomVideo = async (userId: string, timezone: string = 'Asia/Dhaka') => {
     // Get today's date in USER's timezone
     const userDate = moment().tz(timezone).format('YYYY-MM-DD');

     // Check if there's already a video selected for today
     let dailyVideo = await DailyVideo.findOne({ date: userDate }).populate('videoId');

     // If no video exists for today OR the referenced video was deleted, select a new one
     if (!dailyVideo || !dailyVideo.videoId) {
          // If dailyVideo exists but videoId is null, delete the stale record
          if (dailyVideo && !dailyVideo.videoId) {
               await DailyVideo.deleteOne({ _id: dailyVideo._id });
          }

          // Fetch all items in TodayPlaylist sorted by serial
          const playlist = await TodayPlaylist.find().sort({ serial: 1 });

          if (playlist.length === 0) {
               // Fallback: Pick a new random video from VideoLibrary (in case playlist is empty)
               const randomVideos = await VideoLibrary.aggregate([{ $sample: { size: 1 } }]);

               if (randomVideos.length === 0) {
                    throw new AppError(StatusCodes.NOT_FOUND, 'No videos found in library');
               }

               const selectedVideo = randomVideos[0];

               // Save the selected video for today in database
               dailyVideo = new DailyVideo({
                    date: userDate,
                    videoId: selectedVideo._id,
               });
               await dailyVideo.save();
               await dailyVideo.populate('videoId');
          } else {
               // Get the last daily video selected before today
               const lastDailyVideo = await DailyVideo.findOne({ date: { $lt: userDate } }).sort({ date: -1 });

               let nextPlaylistItem;
               if (lastDailyVideo) {
                    const lastVideoIdStr = lastDailyVideo.videoId.toString();
                    const lastIndex = playlist.findIndex((item) => item.videoId.toString() === lastVideoIdStr);

                    if (lastIndex !== -1 && lastIndex < playlist.length - 1) {
                         nextPlaylistItem = playlist[lastIndex + 1];
                    } else {
                         // Loop back to start (or if last video is no longer in playlist)
                         nextPlaylistItem = playlist[0];
                    }
               } else {
                    // First time, select the first video in the playlist
                    nextPlaylistItem = playlist[0];
               }

               // Save the selected video for today in database
               dailyVideo = new DailyVideo({
                    date: userDate,
                    videoId: nextPlaylistItem.videoId,
               });
               await dailyVideo.save();
               await dailyVideo.populate('videoId');
          }
     }

     // Double-check videoId exists after populate
     if (!dailyVideo.videoId) {
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to load video data');
     }

     // Get the video data and add favorite status
     const videoData = dailyVideo.videoId as any;
     const isFev = await getFevVideosOrNot(videoData._id.toString(), userId);

     return {
          ...videoData.toObject(),
          isFev,
     };
};

const getSingleVideoFromDb = async (id: string, userId: string) => {
     const result = await VideoLibrary.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     const hasSubscription = await User.hasActiveSubscription(userId);
     const isFev = await getFevVideosOrNot(id, userId);
     if (hasSubscription) {
          // If the user has an active subscription or the video is free
          const data = {
               ...result.toObject(),
               isFev,
          };
          return data;
     }

     // If the user doesn't have a subscription and the video is paid
     throw new AppError(StatusCodes.FORBIDDEN, 'You do not have access');
};

const getTodayPlaylist = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(TodayPlaylist.find().populate('videoId'), query);

     const result = await queryBuilder.fields().filter().paginate().modelQuery.exec();
     const meta = await queryBuilder.countTotal();

     return { result, meta };
};

const addVideosToPlaylist = async (payload: { videoIds: string[] }) => {
     const { videoIds } = payload;

     if (!videoIds || !Array.isArray(videoIds) || videoIds.length === 0) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Please provide an array of videoIds');
     }

     // Validate that all video IDs exist in the Videos collection
     const existingVideosCount = await VideoLibrary.countDocuments({ _id: { $in: videoIds } });
     if (existingVideosCount !== videoIds.length) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'One or more video IDs do not exist in the database');
     }

     // Find already existing videoIds in the playlist to avoid duplication
     const existingPlaylistItems = await TodayPlaylist.find({ videoId: { $in: videoIds } });
     const existingVideoIdsInPlaylist = existingPlaylistItems.map((item) => item.videoId.toString());

     // Filter out videoIds that are already in the playlist
     const newVideoIds = videoIds.filter((id) => !existingVideoIdsInPlaylist.includes(id));
     if (newVideoIds.length === 0) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'All selected videos are already in the playlist');
     }

     // Find the current max serial
     const lastItem = await TodayPlaylist.findOne().sort({ serial: -1 });
     let currentSerial = lastItem ? lastItem.serial : 0;

     const newItems = newVideoIds.map((id) => {
          currentSerial += 1;
          return {
               videoId: id,
               serial: currentSerial,
          };
     });

     const result = await TodayPlaylist.insertMany(newItems);
     return result;
};

const removeVideoFromPlaylist = async (id: string) => {
     const result = await TodayPlaylist.findByIdAndDelete(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found in the playlist');
     }
     return result;
};

const updatePlaylistOrder = async (videoIds: string[]) => {
     if (!videoIds || !Array.isArray(videoIds) || videoIds.length === 0) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Please provide an ordered list of video IDs');
     }

     // Check for duplicates in the provided array
     const uniqueIds = Array.from(new Set(videoIds));
     if (uniqueIds.length !== videoIds.length) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Duplicate video IDs are not allowed in the order list');
     }

     // Fetch the current items matching these videoIds to get their existing serials
     const currentItems = await TodayPlaylist.find({ videoId: { $in: videoIds } });
     if (currentItems.length !== videoIds.length) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'One or more video IDs in the order list do not exist in the playlist');
     }

     // Extract and sort their existing serial numbers in ascending order
     const sortedSerials = currentItems.map((item) => item.serial).sort((a, b) => a - b);

     // Pass 1: Set serials to temporary negative values to free up positive serial slots
     const tempBulkOps = videoIds.map((id, index) => ({
          updateOne: {
               filter: { videoId: id },
               update: { $set: { serial: -sortedSerials[index] } },
          },
     }));
     await TodayPlaylist.bulkWrite(tempBulkOps);

     // Pass 2: Set serials to their final positive values
     const finalBulkOps = videoIds.map((id, index) => ({
          updateOne: {
               filter: { videoId: id },
               update: { $set: { serial: sortedSerials[index] } },
          },
     }));
     await TodayPlaylist.bulkWrite(finalBulkOps);

     return { success: true, message: 'Playlist order updated successfully' };
};

export const TodayVideoService = {
     getTodayRandomVideo,
     getSingleVideoFromDb,
     getTodayPlaylist,
     addVideosToPlaylist,
     removeVideoFromPlaylist,
     updatePlaylistOrder,
};
