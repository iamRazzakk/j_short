import { StatusCodes } from 'http-status-codes';
import AppError from '../../../../errors/AppError';
import QueryBuilder from '../../../builder/QueryBuilder';
import { IVideo, IVideoLibrary, VideoIdInput } from './videoManagement.interface';
import { Category } from '../../category/category.model';
import { Types } from 'mongoose';
import { VideoLibrary } from './videoManagement.model';
import { Videos } from '../videos/video.model';
import { IVideos } from '../videos/video.interface';
import { SubCategory } from '../../subCategorys/subCategory.model';
import { ICategory } from '../../category/category.interface';
import { ISubCategory } from '../../subCategorys/subCategory.interface';
import axios from 'axios';
import config from '../../../../config';
import { DailyVideo, TodayPlaylist } from '../../todayVideo/today.model';

// Get videos with secure URLs
const getVideos = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(VideoLibrary.find({}), query);
     const videos = await queryBuilder.fields().filter().search(['title']).sort().paginate().modelQuery.exec();
     const meta = await queryBuilder.countTotal();
     return {
          videos,
          meta,
     };
};

const generateUploadUrl = async (payload: { title?: string; fileName: string }) => {
     const { title, fileName } = payload;

     if (!fileName) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'File name is required');
     }
     const createResponse = await axios.post(
          `https://video.bunnycdn.com/library/${config.bunnyCDN.stream_library_id}/videos`,
          {
               title: title || fileName,
          },
          {
               headers: {
                    'AccessKey': config.bunnyCDN.stream_api_key,
                    'Content-Type': 'application/json',
               },
          },
     );

     const videoId = createResponse.data.guid;
     const libraryId = config.bunnyCDN.stream_library_id as string;

     const uploadUrl = `https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`;
     const embedUrl = `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`;
     return {
          videoId,
          uploadUrl,
          apiKey: config.bunnyCDN.stream_api_key,
          embedUrl,
          libraryId,
     };
};

const saveVideoMetadata = async (id: string, payload: IVideo) => {
     const { videoId, title, description, thumbnailUrl, duration, equipment, downloadUrl } = payload;

     if (!videoId) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Video ID is required');
     }

     const libraryId = config.bunnyCDN.stream_library_id as string;

     // Generate secure URLs
     // const secureUrls = getSecureVideoUrl(videoId, libraryId);

     const video = await VideoLibrary.create({
          videoId,
          libraryId,
          title: title || 'Untitled Video',
          description: description || '',
          videoUrl: `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`,
          thumbnailUrl: thumbnailUrl,
          status: 'active',
          downloadUrl: downloadUrl || '',
          duration: duration || 0,
          equipment: equipment || [],
          uploadedBy: new Types.ObjectId(id),
          uploadedAt: new Date(),
     });

     return video;
};

const uploadThumbnail = async (payload: { thumbnailUrl: string }) => {
     const { thumbnailUrl } = payload;

     if (!thumbnailUrl) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Thumbnail file is required');
     }
     // console.log('🖼️ Uploading thumbnail for video:', videoId);

     // await axios.post(
     //      `https://video.bunnycdn.com/library/${config.bunnyCDN.stream_library_id}/videos/${videoId}/thumbnail`,
     //      thumbnailFile.buffer,
     //      {
     //           headers: {
     //                AccessKey: config.bunnyCDN.stream_api_key,
     //                "Content-Type": thumbnailFile.mimetype || "image/jpeg",
     //           },
     //           maxBodyLength: Infinity,
     //      }
     // )
     // await VideoLibrary.findOneAndUpdate(
     //      { videoId },
     //      {
     //           $set: {
     //                videoId,
     //                libraryId: config.bunnyCDN.stream_library_id,
     //           },
     //      },
     //      { upsert: true }
     // )
     // const thumbnailUrl = `https://iframe.mediadelivery.net/api/thumbnail/${config.bunnyCDN.stream_library_id}/${videoId}?width=240&height=135&time=1`
     return thumbnailUrl;
};

const addVideo = async (payload: IVideo) => {
     // Generate secure URLs before saving
     // const secureUrls = getSecureVideoUrl(payload.videoId, config.bunnyCDN.stream_library_id as string);

     const video = await VideoLibrary.create(payload);

     if (!video) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to add video');
     }

     return video;
};

const updateVideo = async (id: string, payload: Partial<IVideo>) => {
     const isExistVideo = await VideoLibrary.findById(id);
     if (!isExistVideo) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }

     // If updating videoId, regenerate secure URLs
     // if (payload.videoId) {
     //      // const secureUrls = getSecureVideoUrl(payload.videoId, config.bunnyCDN.stream_library_id as string);
     //      payload.embedUrl = secureUrls.embedUrl;
     //      payload.videoUrl = secureUrls.embedUrl;
     // }

     const result = await VideoLibrary.findByIdAndUpdate(id, payload, { new: true });
     if (!result) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to update video');
     }
     return result;
};

const statusChangeVideo = async (id: string, status: string) => {
     const result = await VideoLibrary.findByIdAndUpdate(id, { $set: { status } }, { new: true });
     if (!result) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to change video status');
     }
     return result;
};
const deleteVideoFromBunnyStream = async (videoId: string): Promise<void> => {
     try {
          const url = `https://video.bunnycdn.com/library/${config.bunnyCDN.stream_library_id}/videos/${videoId}`;
          await axios.delete(url, {
               headers: {
                    'AccessKey': config.bunnyCDN.stream_api_key,
                    'Content-Type': 'application/json',
               },
          });
     } catch (error: any) {
          console.error('❌ Failed to delete video from Bunny Stream:', error.response?.data || error.message);
          // Don't throw error, just log it - we still want to delete from database
     }
};
const removeVideo = async (id: string) => {
     const isExistVideo = await VideoLibrary.findById(id);
     if (!isExistVideo) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }
     if (isExistVideo.videoId) {
          await deleteVideoFromBunnyStream(isExistVideo.videoId);
     }
     const result = await VideoLibrary.findByIdAndDelete(id);
     if (!result) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to delete video');
     }
     await DailyVideo.deleteMany({ videoId: id });
     await TodayPlaylist.deleteMany({ videoId: id });

     return result;
};

const getSingleVideoForAdmin = async (id: string) => {
     const result = await VideoLibrary.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Video not found');
     }

     // Generate fresh secure URLs
     // const secureUrls = getSecureVideoUrl(result.videoId, result.libraryId as string);

     // const data = {
     //      ...result.toObject(),
     //      secureEmbedUrl: secureUrls.embedUrl,
     //      secureThumbnailUrl: secureUrls.thumbnailUrl,
     // };
     return result;
};

const copyVideo = async (videoIds: VideoIdInput, categoryId: string | Types.ObjectId, subCategoryId?: string | Types.ObjectId | null) => {
     try {
          // Convert single videoId to array for uniform processing
          const videoIdArray: (string | Types.ObjectId)[] = Array.isArray(videoIds) ? videoIds : [videoIds];

          if (videoIdArray.length === 0) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'No video IDs provided');
          }

          // Fetch category and subcategory info once (shared for all videos)
          const fetchPromises: Promise<ICategory | ISubCategory | null>[] = [];

          if (categoryId) {
               fetchPromises.push(Category.findById(categoryId));
          }

          if (subCategoryId) {
               fetchPromises.push(SubCategory.findById(subCategoryId));
          }

          const results = await Promise.all(fetchPromises);
          const category: ICategory | null = categoryId ? (results[0] as ICategory) : null;
          const subCategory: ISubCategory | null = subCategoryId ? (results[results.length - 1] as ISubCategory) : null;

          // Validation
          if (categoryId && !category) {
               throw new AppError(StatusCodes.NOT_FOUND, 'Category not found');
          }

          if (subCategoryId && !subCategory) {
               throw new AppError(StatusCodes.NOT_FOUND, 'SubCategory not found');
          }

          // Process videos in batches for better performance
          const batchSize: number = 15;
          const results_data: IVideos[] = [];

          for (let i = 0; i < videoIdArray.length; i += batchSize) {
               const batch = videoIdArray.slice(i, i + batchSize);

               // Fetch all videos in current batch
               const videosPromises: Promise<IVideoLibrary | null>[] = batch.map((videoId: string | Types.ObjectId) => VideoLibrary.findById(videoId));
               const videos: (IVideoLibrary | null)[] = await Promise.all(videosPromises);

               // Prepare new video documents
               const newVideosData: IVideos[] = [];
               const validVideos: (string | Types.ObjectId)[] = [];

               videos.forEach((video: IVideoLibrary | null, index: number) => {
                    if (video) {
                         const videoData = video.toObject();
                         const { _id, __v, ...videoDataWithoutId } = videoData;

                         // Build new video object dynamically
                         const newVideoData: IVideos = {
                              ...videoDataWithoutId,
                              categoryId: categoryId ? new Types.ObjectId(categoryId) : null,
                              category: category?.name || '',
                         };

                         // Add subcategory data only if provided
                         if (subCategoryId && subCategory) {
                              newVideoData.subCategoryId = new Types.ObjectId(subCategoryId);
                              newVideoData.subCategory = subCategory.name || '';
                              newVideoData.type = subCategory.type || '';
                         }

                         newVideosData.push(newVideoData);
                         validVideos.push(batch[index]);
                    }
               });

               if (newVideosData.length > 0) {
                    try {
                         // Bulk insert for better performance
                         const savedVideos: IVideos[] = await Videos.insertMany(newVideosData, { ordered: false });

                         // Update counts in parallel
                         const countUpdatePromises: Promise<any>[] = [];

                         if (categoryId) {
                              countUpdatePromises.push(
                                   Category.findByIdAndUpdate(categoryId, {
                                        $inc: { videoCount: savedVideos.length },
                                   }),
                              );
                         }

                         if (subCategoryId) {
                              countUpdatePromises.push(
                                   SubCategory.findByIdAndUpdate(subCategoryId, {
                                        $inc: { videoCount: savedVideos.length },
                                   }),
                              );
                         }

                         await Promise.all(countUpdatePromises);

                         results_data.push(...savedVideos);
                    } catch {
                         throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to copy video(s)');
                    }
               }

               // Add small delay between batches to avoid overwhelming DB
               if (i + batchSize < videoIdArray.length) {
                    await new Promise<void>((resolve) => setTimeout(resolve, 50));
               }
          }
          // Return single object if single video was requested
          if (!Array.isArray(videoIds) && results_data.length === 1) {
               return results_data[0];
          }

          return results_data;
     } catch (error: any) {
          // Re-throw AppError instances
          if (error instanceof AppError) {
               throw error;
          }
          // Generic error
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to copy video(s)');
     }
};

// ==============================================================================================================

// const uploadVideoa = (req: Request) => {
//      return new Promise((resolve, reject) => {
//           const busboy = Busboy({
//                headers: req.headers,
//           });

//           let videoStream: PassThrough | null = null;
//           let thumbnailStream: PassThrough | null = null;
//           let videoFileName = '';
//           let thumbnailFileName = '';
//           let thumbnailMimeType = '';
//           const timestamp = Date.now();
//           const videoPath = `uploads/videos/${timestamp}`;
//           const thumbnailPath = `uploads/thumbnails/${timestamp}`;
//           const uploadPromises: Promise<void>[] = [];
//           let hasVideo = false;
//           let hasThumbnail = false;
//           let uploadError: Error | null = null;

//           const cleanup = (): void => {
//                if (videoStream) videoStream.destroy();
//                if (thumbnailStream) thumbnailStream.destroy();
//           };

//           busboy.on('file', (fieldname: string, file: NodeJS.ReadableStream, info: { filename: string; encoding: string; mimeType: string }) => {
//                const { filename, mimeType } = info;

//                // Video upload
//                if (fieldname === 'video') {
//                     if (!mimeType.startsWith('video/')) {
//                          file.resume();
//                          uploadError = new Error('Invalid video file type');
//                          return;
//                     }

//                     hasVideo = true;
//                     videoFileName = filename;
//                     videoStream = new PassThrough();

//                     videoStream.on('error', (err: Error) => {
//                          console.error('Video stream error:', err);
//                          uploadError = err;
//                     });

//                     file.on('error', (err: Error) => {
//                          console.error('Video file error:', err);
//                          uploadError = err;
//                     });

//                     file.pipe(videoStream);

//                     const uploadPromise = this.uploadToStorage(videoStream, videoPath, videoFileName, mimeType);
//                     uploadPromises.push(uploadPromise);
//                }

//                // Thumbnail upload
//                if (fieldname === 'thumbnail') {
//                     if (!mimeType.startsWith('image/')) {
//                          file.resume();
//                          uploadError = new Error('Invalid thumbnail file type');
//                          return;
//                     }

//                     hasThumbnail = true;
//                     thumbnailFileName = filename;
//                     thumbnailMimeType = mimeType || 'image/jpeg';
//                     thumbnailStream = new PassThrough();

//                     thumbnailStream.on('error', (err: Error) => {
//                          console.error('Thumbnail stream error:', err);
//                          uploadError = err;
//                     });

//                     file.on('error', (err: Error) => {
//                          console.error('Thumbnail file error:', err);
//                          uploadError = err;
//                     });

//                     file.pipe(thumbnailStream);

//                     const uploadPromise = this.uploadToStorage(thumbnailStream, thumbnailPath, thumbnailFileName, thumbnailMimeType, 10 * 60 * 1000);
//                     uploadPromises.push(uploadPromise);
//                }
//           });

//           busboy.on('error', (err: Error) => {
//                console.error('Busboy error:', err);
//                cleanup();
//                reject(new Error('Upload parsing failed'));
//           });

//           busboy.on('finish', async () => {
//                try {
//                     if (uploadError) {
//                          cleanup();
//                          reject(uploadError);
//                          return;
//                     }

//                     if (!hasVideo) {
//                          cleanup();
//                          reject(new Error('Video file is required'));
//                          return;
//                     }

//                     if (!hasThumbnail) {
//                          cleanup();
//                          reject(new Error('Thumbnail file is required'));
//                          return;
//                     }

//                     // All uploads complete
//                     await Promise.all(uploadPromises);

//                     // URLs generate koro
//                     const downloadUrl = `https://${this.config.storage_pull_zone}/${videoPath}/${videoFileName}`;
//                     const thumbnailUrl = `https://${this.config.storage_pull_zone}/${thumbnailPath}/${thumbnailFileName}`;

//                     // Stream video create koro
//                     const streamData = await this.createStreamVideo(videoFileName);

//                     const videoId = streamData.guid;
//                     const libraryId = this.config.stream_library_id;
//                     const videoUrl = `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`;

//                     cleanup();

//                     resolve({
//                          libraryId,
//                          videoId,
//                          thumbnailUrl,
//                          videoUrl,
//                          downloadUrl,
//                     });
//                } catch (error: any) {
//                     cleanup();
//                     reject(error);
//                }
//           });

//           req.on('error', (err: Error) => {
//                console.error('Request error:', err);
//                cleanup();
//                reject(new Error('Request failed'));
//           });

//           req.pipe(busboy);
//      });
// };

// function createUploadContext(req: Request) {
//      const timestamp = Date.now();

//      const context = {
//           req,
//           busboy: Busboy({ headers: req.headers }),
//           videoStream: null as PassThrough | null,
//           thumbnailStream: null as PassThrough | null,
//           videoFileName: '',
//           thumbnailFileName: '',
//           thumbnailMimeType: '',
//           videoPath: `uploads/videos/${timestamp}`,
//           thumbnailPath: `uploads/thumbnails/${timestamp}`,
//           uploadPromises: [] as Promise<void>[],
//           uploadError: null as Error | null,
//           hasVideo: false,
//           hasThumbnail: false,
//           cleanup() {
//                this.videoStream?.destroy();
//                this.thumbnailStream?.destroy();
//           },
//      };

//      return context;
// }

// async function handleBusboy(req: Request, context: ReturnType<typeof createUploadContext>) {
//      const { busboy, cleanup } = context;

//      return new Promise<void>((resolve, reject) => {
//           busboy.on('file', (fieldname, file, info) => handleFileField(fieldname, file, info, context));

//           busboy.on('error', (err) => {
//                console.error('Busboy error:', err);
//                cleanup();
//                reject(new Error('Upload parsing failed'));
//           });

//           busboy.on('finish', resolve);

//           req.on('error', (err) => {
//                console.error('Request error:', err);
//                cleanup();
//                reject(new Error('Request failed'));
//           });

//           req.pipe(busboy);
//      });
// }

// function handleFileField(fieldname: string, file: NodeJS.ReadableStream, info: { filename: string; mimeType: string }, context: ReturnType<typeof createUploadContext>) {
//      const { filename, mimeType } = info;

//      if (fieldname === 'video') {
//           if (!mimeType.startsWith('video/')) {
//                file.resume();
//                context.uploadError = new Error('Invalid video file type');
//                return;
//           }

//           context.hasVideo = true;
//           context.videoFileName = filename;
//           context.videoStream = new PassThrough();

//           pipeStreamWithErrorHandling(file, context.videoStream, (err) => (context.uploadError = err));

//           const promise = uploadToStorage(context.videoStream, context.videoPath, context.videoFileName, mimeType);

//           context.uploadPromises.push(promise);
//      }

//      if (fieldname === 'thumbnail') {
//           if (!mimeType.startsWith('image/')) {
//                file.resume();
//                context.uploadError = new Error('Invalid thumbnail file type');
//                return;
//           }

//           context.hasThumbnail = true;
//           context.thumbnailFileName = filename;
//           context.thumbnailMimeType = mimeType || 'image/jpeg';
//           context.thumbnailStream = new PassThrough();

//           pipeStreamWithErrorHandling(file, context.thumbnailStream, (err) => (context.uploadError = err));

//           const promise = uploadToStorage(context.thumbnailStream, context.thumbnailPath, context.thumbnailFileName, context.thumbnailMimeType, 10 * 60 * 1000);

//           context.uploadPromises.push(promise);
//      }
// }
// function pipeStreamWithErrorHandling(source: NodeJS.ReadableStream, target: PassThrough, onError: (err: Error) => void) {
//      target.on('error', onError);
//      source.on('error', onError);
//      source.pipe(target);
// }
// function uploadToStorage(stream: NodeJS.ReadableStream, folderPath: string, filename: string, contentType: string, timeout = 20 * 60 * 1000): Promise<void> {
//      const fullUrl = `https://storage.bunnycdn.com/${config.bunnyCDN.storage_zone}/${folderPath}/${filename}`;

//      return axios
//           .put(fullUrl, stream, {
//                headers: {
//                     'AccessKey': config.bunnyCDN.,
//                     'Content-Type': contentType,
//                },
//                maxBodyLength: Infinity,
//                maxContentLength: Infinity,
//                timeout,
//           })
//           .then(() => {});
// }
// async function buildFinalUploadResponse(context: ReturnType<typeof createUploadContext>) {
//      const { hasVideo, hasThumbnail, videoPath, thumbnailPath, videoFileName, thumbnailFileName } = context;

//      if (!hasVideo) throw new Error('Video file is required');
//      if (!hasThumbnail) throw new Error('Thumbnail file is required');

//      const downloadUrl = `https://${config.bunnyCDN.storage_pull_zone}/${videoPath}/${videoFileName}`;
//      const thumbnailUrl = `https://${config.bunnyCDN.storage_pull_zone}/${thumbnailPath}/${thumbnailFileName}`;

//      const streamRes = await axios.post(
//           `https://video.bunnycdn.com/library/${config.bunnyCDN.stream_library_id}/videos`,
//           {
//                title: videoFileName,
//                source: downloadUrl,
//           },
//           {
//                headers: {
//                     'AccessKey': config.bunnyCDN.stream_api_key,
//                     'Content-Type': 'application/json',
//                },
//           },
//      );

//      const videoId = streamRes.data.guid;
//      const libraryId = config.bunnyCDN.stream_library_id;
//      const videoUrl = `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`;

//      return {
//           success: true,
//           videoId,
//           libraryId,
//           videoUrl,
//           thumbnailUrl,
//           downloadUrl,
//      };
// }
// const uploadVideo = async (req: Request) => {
//      return new Promise((resolve, reject) => {
//           (async () => {
//                const context = createUploadContext(req);

//                try {
//                     await handleBusboy(req, context);
//                     if (context.uploadError) throw context.uploadError;

//                     await Promise.all(context.uploadPromises);

//                     const response = await buildFinalUploadResponse(context);
//                     resolve(response);
//                } catch (error) {
//                     context.cleanup();
//                     reject(error);
//                }
//           })();
//      });
// };
export const videoManagementService = {
     getVideos,
     addVideo,
     updateVideo,
     statusChangeVideo,
     removeVideo,
     getSingleVideoForAdmin,
     copyVideo,
     generateUploadUrl,
     saveVideoMetadata,
     uploadThumbnail,
     // getSecureVideoUrl, // Export for frontend use
};
