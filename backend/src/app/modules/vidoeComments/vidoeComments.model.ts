import mongoose, { Schema } from 'mongoose';
import { IComments } from './vidoeComments.interface';

const commentSchema = new Schema<IComments>(
     {
          commentCreatorId: {
               type: Schema.Types.ObjectId,
               required: true,
               ref: 'User',
          },
          videoId: { type: Schema.Types.ObjectId, required: true, refPath: 'type' },
          challengeId: { type: Schema.Types.ObjectId, ref: 'Challenge', default: null },
          content: { type: String, required: true },
          type: { type: String, required: true, enum: ['Videos', 'ChallengeVideo'], default: 'Videos' },
          likes: { type: Number, default: 0 },
          likedBy: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
          replies: [{ type: Schema.Types.ObjectId, ref: 'VideoComment' }],
          depth: { type: Number, default: 1 },
          parentId: { type: Schema.Types.ObjectId, ref: 'VideoComment', default: null },
     },
     { timestamps: true },
);
// remove the likedBy field in response
commentSchema.set('toJSON', {
     transform: (doc, ret) => {
          delete (ret as any).likedBy;
          return ret;
     },
});
export const VideoComment = mongoose.model<IComments>('VideoComment', commentSchema);
