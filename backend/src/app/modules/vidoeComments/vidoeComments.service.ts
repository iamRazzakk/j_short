import { StatusCodes } from 'http-status-codes';
import AppError from '../../../errors/AppError';
import QueryBuilder from '../../builder/QueryBuilder';
import { Community } from '../community/community.model';
import { User } from '../user/user.model';
import { VideoComment } from './vidoeComments.model';
import { Videos } from '../admin/videos/video.model';
import { ChallengeVideo } from '../admin/challenges/challenges.model';

// create comment - MAIN COMMENT (depth 0)
const createCommentToDB = async (commentCreatorId: string, videoId: string, content: string) => {
     if (!content.trim()) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Content cannot be empty');
     }

     let findVideo = await Videos.findById(videoId);
     let videoType = 'Videos'; // Use a consistent naming convention

     if (!findVideo) {
          findVideo = await ChallengeVideo.findById(videoId);
          videoType = 'ChallengeVideo';
     }

     if (!findVideo) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Post not found!');
     }

     const user = await User.findById(commentCreatorId);
     if (!user) {
          throw new AppError(StatusCodes.NOT_FOUND, 'User not found!');
     }

     const newComment = new VideoComment({
          commentCreatorId,
          videoId,
          type: videoType,
          challengeId: videoType === 'ChallengeVideo' ? (findVideo as any).challengeId?.toString() : null,
          content,
          likes: 0,
          replies: [],
          depth: 0,
     });

     await newComment.save();

     // FIXED: Match the strings exactly as defined above
     let result;
     if (videoType === 'Videos') {
          result = await Videos.findByIdAndUpdate(videoId, {
               $push: { comments: newComment._id },
          });
     } else {
          result = await ChallengeVideo.findByIdAndUpdate(videoId, {
               $push: { comments: newComment._id },
          });
     }

     if (!result) {
          // If we reach here, the video existed 5 lines ago but vanished now (rare)
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to update post');
     }

     return newComment;
};


const getComments = async (videoId: string, userId: string, query: Record<string, unknown>) => {
     // Recursive populate function
     const populateReplies = (depth: number = 2): any => {
          if (depth === 0) return null;

          return {
               path: 'replies',
               populate: [
                    {
                         path: 'commentCreatorId',
                         select: 'name image email',
                    },
                    populateReplies(depth - 1),
               ].filter(Boolean),
               options: { sort: { createdAt: 1 } },
          };
     };

     const page = Number(query.page) || 1;
     const limit = Number(query.limit) || 10;
     const skip = (page - 1) * limit;

     const comments = await VideoComment.find({ videoId, depth: 0 })
          .populate('commentCreatorId', 'name image createdAt')
          .populate(populateReplies(2))
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec();

     const total = await VideoComment.countDocuments({ videoId, depth: 0 });

     const addIsLiked = (comment: any): any => {
          const commentObj = comment.toObject ? comment.toObject() : comment;

          if (!commentObj._id || !commentObj.content || commentObj.type === 'Buffer') {
               return null;
          }

          const isLiked =
               commentObj.likedBy?.some((id: any) => {
                    const idStr = id?.toString() || '';
                    return idStr === userId;
               }) || false;

          const repliesWithIsLiked = (commentObj.replies || [])
               .map((reply: any) => {
                    if (typeof reply === 'object' && reply.buffer) {
                         return null;
                    }

                    if (reply && !reply.content && !reply.commentCreatorId) {
                         return null;
                    }
                    return addIsLiked(reply);
               })
               .filter((reply: any) => reply !== null);

          return {
               ...commentObj,
               isLiked,
               replies: repliesWithIsLiked,
          };
     };

     const commentsWithFavorites = comments.map((comment: any) => addIsLiked(comment)).filter((comment: any) => comment !== null);

     const meta = {
          page,
          limit,
          total,
          totalPage: Math.ceil(total / limit),
     };

     return { comments: commentsWithFavorites, meta };
};
// like comments - NO CHANGES NEEDED
const likeComment = async (commentId: string, userId: string) => {
     const user = await User.findById(userId);
     if (!user) {
          throw new AppError(StatusCodes.NOT_FOUND, 'User not found!');
     }
     const updatedComment = await VideoComment.findOneAndUpdate(
          { _id: commentId, likedBy: { $ne: userId } },
          {
               $inc: { likes: 1 },
               $push: { likedBy: userId },
          },
          { new: true, runValidators: true },
     );

     if (!updatedComment) {
          const unlikedComment = await VideoComment.findOneAndUpdate(
               { _id: commentId, likedBy: { $in: [userId] } },
               {
                    $inc: { likes: -1 },
                    $pull: { likedBy: userId },
               },
               { new: true, runValidators: true },
          );

          if (!unlikedComment) {
               throw new AppError(StatusCodes.NOT_FOUND, 'Comment not found or user has not liked it yet');
          }

          return { likes: unlikedComment.likes };
     }

     return { likes: updatedComment.likes };
};


const replyToComment = async (commentId: string, commentCreatorId: string, content: string) => {
     if (!content.trim()) {
          throw new AppError(StatusCodes.BAD_REQUEST, 'Reply content cannot be empty');
     }

     const parentComment = await VideoComment.findById(commentId).lean();

     if (!parentComment) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Parent comment not found');
     }

     let findVideo = await Videos.findById(parentComment.videoId);
     let videoType = 'Videos';

     if (!findVideo) {
          findVideo = await ChallengeVideo.findById(parentComment.videoId);
          videoType = 'ChallengeVideo';
     }

     if (!findVideo) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Associated video not found');
     }

     const user = await User.findById(commentCreatorId);
     if (!user) {
          throw new AppError(StatusCodes.NOT_FOUND, 'User not found');
     }

     let newDepth = (parentComment.depth || 0) + 1;
     let actualParentId = parentComment._id;

     if (newDepth > 2) {
          newDepth = 2;
          let currentComment = parentComment;

          while (currentComment.depth > 1 && currentComment.parentId) {
               const foundComment = await VideoComment.findById(currentComment.parentId).lean();
               if (!foundComment) break;
               currentComment = foundComment;
          }

          if (currentComment && currentComment.depth === 1) {
               actualParentId = currentComment._id;
          }
     }

     const reply = new VideoComment({
          commentCreatorId,
          videoId: parentComment.videoId,
          type: videoType,
          challengeId: videoType === 'ChallengeVideo' ? (findVideo as any).challengeId?.toString() : null,
          content,
          likes: 0,
          replies: [],
          depth: newDepth,
          parentId: actualParentId,
     });

     await reply.save();

     const result = await VideoComment.findByIdAndUpdate(actualParentId, {
          $push: { replies: reply._id },
     });

     if (!result) {
          throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, 'Failed to update parent comment');
     }

     return reply;
};
// edit comments - NO MAJOR CHANGES NEEDED
const editComment = async (commentId: string, payload: string, commentCreatorId: string) => {
     const isExist: any = await VideoComment.findById(commentId).populate('replies');

     if (!isExist) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Comment not found!');
     }

     if (isExist.commentCreatorId.toString() !== commentCreatorId) {
          throw new AppError(StatusCodes.FORBIDDEN, 'You are not authorized to edit this comment');
     }
     const updateComment = await VideoComment.findByIdAndUpdate(commentId, { content: payload }, { new: true });

     if (!updateComment) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Comment not found');
     }

     return updateComment;
};

const deleteComment = async (commentId: string, commentCreatorId: string) => {
     const commentToDelete = await VideoComment.findById(commentId);

     if (!commentToDelete) {
          throw new AppError(StatusCodes.NOT_FOUND, 'Comment not found!');
     }

     if (commentToDelete.commentCreatorId.toString() !== commentCreatorId) {
          throw new AppError(StatusCodes.FORBIDDEN, 'You are not authorized to delete this comment');
     }

     const recursiveDelete = async (id: string) => {
          const comment = await VideoComment.findById(id);

          if (comment && comment.replies && comment.replies.length > 0) {
               for (const replyId of comment.replies) {
                    await recursiveDelete(replyId.toString());
               }
          }

          // Final delete call
          await VideoComment.findByIdAndDelete(id);
     };

     await recursiveDelete(commentId);

     if (commentToDelete.depth === 0) {
          await Community.findByIdAndUpdate(commentToDelete.videoId, {
               $pull: { comments: commentId },
          });
     }

     await VideoComment.updateMany({ replies: commentId }, { $pull: { replies: commentId } });

     return { success: true, message: 'Comment and its replies deleted successfully' };
};

const getAllVideoComments = async (query: Record<string, unknown>) => {
     const queryBuilder = new QueryBuilder(VideoComment.find().populate('commentCreatorId', 'name image').populate('videoId', 'title thumbnailUrl').sort({ createdAt: -1 }), query);

     const result = await queryBuilder.fields().filter().paginate().modelQuery;
     const meta = await queryBuilder.countTotal();

     return {
          comments: result,
          meta,
     };
};
export const CommentsService = {
     createCommentToDB,
     likeComment,
     replyToComment,
     getComments,
     editComment,
     deleteComment,
     getAllVideoComments,
};
