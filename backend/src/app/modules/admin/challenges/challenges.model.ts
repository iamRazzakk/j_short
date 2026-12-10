import mongoose, { Schema } from 'mongoose';
import { IChallenge } from './challenges.interface';
const VideoSchema = new Schema<IChallenge>(
     {
          title: { type: String, required: true },
          serial: { type: Number, required: false, default: 1 },
          challengeId: { type: Schema.Types.ObjectId, ref: 'ChallengeCategory', required: true },
          challengeName: { type: String, required: true, trim: true },
          duration: { type: String, default: '00:00' },
          thumbnailUrl: { type: String, default: '' },
          libraryId: { type: String, required: true },
          videoId: { type: String, required: true },
          videoUrl: { type: String, default: '' },
          downloadUrl: { type: String, default: '' },
          description: { type: String, required: true },
          publishAt: { type: Date, default: Date.now },
          status: { type: String, enum: ['active', 'inactive'], default: 'active' },
          comments: [{ type: Schema.Types.ObjectId, ref: 'Comment' }],
     },
     { timestamps: true },
);
export const ChallengeVideo = mongoose.model<IChallenge>('ChallengeVideo', VideoSchema);
