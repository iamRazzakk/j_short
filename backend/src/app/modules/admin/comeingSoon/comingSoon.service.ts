// Importing required dependencies
import { StatusCodes } from 'http-status-codes';
import AppError from '../../../../errors/AppError';
import { IComingSoon } from './comingSoon.interface';
import { ComingSoon } from './comingSoon.model';
import QueryBuilder from '../../../builder/QueryBuilder';
import { Favorite } from '../../favorite/favorite.model';
import { User } from '../../user/user.model';
import { VideoLibrary } from '../videosManagement/videoManagement.model';
const getFevVideosOrNot = async (videoId: string, userId: string) => {
     const favorite = await Favorite.findOne({ videoId, userId });
     return favorite ? true : false;
};
const createComingSoon = async (payload: IComingSoon) => {
     if (payload.videoOriginalId) {
          const src = await VideoLibrary.findById(payload.videoOriginalId);
          if (!src) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Video not found in video library');
          }
          payload.videoId = src.videoId;
          payload.videoUrl = src.videoUrl;
          payload.libraryId = src.libraryId;
          payload.duration = src.duration;
     }

     const hasAnyVideoField = Boolean(payload.videoUrl) || Boolean(payload.videoId) || Boolean(payload.libraryId);
     const hasChallenge = Boolean(payload.challengeId);

     if (!payload.type) {
          payload.type = hasAnyVideoField ? 'video' : 'challenge';
     }
     if (hasAnyVideoField && hasChallenge) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Video and challenge cannot be set together');
     }

     if (payload.type === 'video') {
          if (!hasAnyVideoField) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Provide at least one of videoUrl, videoId, or libraryId for video type');
          }
          if (hasChallenge) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Remove challengeId for video type');
          }
     }

     if (payload.type === 'challenge') {
          if (hasAnyVideoField) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Remove video fields for challenge type');
          }
          if (!hasChallenge) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'challengeId is required for challenge type');
          }
     }
     const deleted = await ComingSoon.deleteMany({});
     if (deleted == null) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to reset previous coming soon entries');
     }

     const created = await ComingSoon.create(payload);
     if (!created) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create coming soon');
     }

     return created;
};
const getAllComingSoon = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(ComingSoon.find({}), query);

     const result = await queryBuilder.fields().sort().paginate().filter().search(['title', 'category', 'subCategory']).modelQuery;

     const meta = await queryBuilder.countTotal();
     return { result, meta };
};

const getComingSoonContentLatest = async (id: string, userId: string) => {
     const result = await ComingSoon.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }
     const isFavorite = await getFevVideosOrNot(id, userId);
     const data = {
          ...result.toObject(),
          isFavorite,
     };
     return data;
};

const getSingleComingSoon = async (id: string) => {
     const result = await ComingSoon.findById(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }
     const data = {
          ...result.toObject(),
     };
     return data;
};

const updateComingSoon = async (id: string, payload: Partial<IComingSoon>) => {
     const existing = await ComingSoon.findById(id);
     if (!existing) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }

     if (payload.videoOriginalId) {
          const src = await VideoLibrary.findById(payload.videoOriginalId);
          if (!src) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Video not found in video library');
          }
          payload.videoId = src.videoId;
          payload.videoUrl = src.videoUrl;
          payload.libraryId = src.libraryId;
          payload.duration = src.duration;
     }

     const hasAnyVideoField = Boolean(payload.videoUrl) || Boolean(payload.videoId) || Boolean(payload.libraryId);
     const hasChallenge = Boolean(payload.challengeId);

     if (!payload.type) {
          payload.type = hasAnyVideoField ? 'video' : hasChallenge ? 'challenge' : existing.type;
     }
     if (hasAnyVideoField && hasChallenge) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Video and challenge cannot be set together');
     }
     if (payload.type === 'video') {
          if (!hasAnyVideoField && existing.type !== 'video') {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Provide at least one of videoUrl, videoId, or libraryId for video type');
          }
          if (hasChallenge) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Remove challengeId for video type');
          }
     }

     if (payload.type === 'challenge') {
          if (hasAnyVideoField) {
               throw new AppError(StatusCodes.BAD_REQUEST, 'Remove video fields for challenge type');
          }
          if (!hasChallenge && existing.type !== 'challenge') {
               throw new AppError(StatusCodes.BAD_REQUEST, 'challengeId is required for challenge type');
          }
     }

     const $set: Record<string, unknown> = { ...payload };
     const $unset: Record<string, 1> = {};

     if (payload.type === 'video') {
          $unset.challengeId = 1;
     }

     if (payload.type === 'challenge') {
          $unset.videoUrl = 1;
          $unset.videoId = 1;
          $unset.libraryId = 1;
          $unset.duration = 1;
          $unset.videoOriginalId = 1;
     }
     Object.keys($set).forEach((k) => {
          if ($set[k as keyof typeof $set] === undefined) delete $set[k as keyof typeof $set];
     });

     const result = await ComingSoon.findByIdAndUpdate(id, Object.keys($unset).length ? { $set, $unset } : { $set }, {
          new: true,
          runValidators: true,
     });

     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }
     return result;
};

const deleteComingSoon = async (id: string) => {
     const result = await ComingSoon.findByIdAndDelete(id);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }
     return result;
};

const getComingSoonLatest = async (userId: string) => {
     const result = await ComingSoon.find().sort({ createdAt: -1 }).limit(3);
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }
     const postsWithFavorites = await Promise.all(
          result.map(async (post: any) => {
               const isFavorite = await getFevVideosOrNot(post._id, userId);
               return {
                    ...post.toObject(),
                    isFavorite,
               };
          }),
     );
     return postsWithFavorites;
};
const updateIsReady = async (id: string, payload: { isReady: 'arrived' | 'ready' }) => {
     const result = await ComingSoon.findByIdAndUpdate(id, payload, {
          new: true,
     });
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }
     return result;
};
const updateComingSoonStatus = async (status: boolean) => {
     const result = await User.updateMany({}, { $set: { comingSoon: status } });
     if (!result) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Coming soon not found');
     }
     return result;
};
export const ComingSoonService = {
     createComingSoon,
     getAllComingSoon,
     getComingSoonLatest,
     getComingSoonContentLatest,
     updateComingSoon,
     getSingleComingSoon,
     deleteComingSoon,
     updateIsReady,
     updateComingSoonStatus,
};
