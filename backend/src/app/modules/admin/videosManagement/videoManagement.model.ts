import mongoose, { Schema } from 'mongoose';
import { IVideo } from './videoManagement.interface';

// 🎥 Video schema with embedded comments
const VideoSchema = new Schema<IVideo>(
     {
          title: { type: String, required: true },
          serial: { type: Number, default: 1 },
          duration: { type: String, required: true },
          equipment: { type: [String], required: true },
          libraryId: { type: String, required: true },
          videoId: { type: String, required: true },
          thumbnailUrl: { type: String, required: true },
          videoUrl: { type: String, required: true },
          downloadUrl: { type: String, required: true },
          description: { type: String, required: true },
          uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
     },
     { timestamps: true },
);

export const VideoLibrary = mongoose.model<IVideo>('VideoLibrary', VideoSchema);
