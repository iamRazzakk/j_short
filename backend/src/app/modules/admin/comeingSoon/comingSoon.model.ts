import mongoose, { Schema } from 'mongoose';
import { IComingSoon } from './comingSoon.interface';
const VideoSchema = new Schema<IComingSoon>(
     {
          title: { type: String, required: true },
          category: { type: String, required: true, trim: true },
          duration: { type: String, required: false, default: '' },
          equipment: { type: [String], required: true },
          thumbnailUrl: { type: String, required: true },
          libraryId: { type: String, required: false, default: '' },
          videoOriginalId: { type: String, required: false, default: '' },
          videoId: { type: String, required: false, default: '' },
          videoUrl: { type: String, required: false, default: '' },
          description: { type: String, required: false, default: '' },
          isReady: { type: String, enum: ['comingSoon', 'itsHere', 'CheckThisOut'], default: 'comingSoon' },
          type: { type: String, enum: ['video', 'challenge'], default: 'video' },
          challengeId: { type: String, required: false, default: '' },
          redirectUrl: { type: String, default: '' },
          status: { type: String, enum: ['active', 'inactive'], default: 'active' },
     },
     { timestamps: true },
);

export const ComingSoon = mongoose.model<IComingSoon>('ComingSoon', VideoSchema);
