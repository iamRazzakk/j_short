import mongoose, { Document } from 'mongoose';

export interface IDailyVideo extends Document {
     date: string;
     videoId: mongoose.Types.ObjectId;
     createdAt: Date;
}

export interface ITodayPlaylist extends Document {
     videoId: mongoose.Types.ObjectId;
     serial: number;
     createdAt: Date;
     updatedAt: Date;
}
