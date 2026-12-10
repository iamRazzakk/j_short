import mongoose from 'mongoose';

export interface IVideo {
     title: string;
     serial: number;
     duration: string;
     equipment: string[];
     videoId: string;
     libraryId: string;
     downloadUrl: string;
     thumbnailUrl: string;
     videoUrl: string;
     description: string;
     uploadedBy: mongoose.Types.ObjectId;
}
export type VideoIdInput = string | mongoose.Types.ObjectId | (string | mongoose.Types.ObjectId)[];
// Type definitions
export interface IVideoLibrary {
     _id: mongoose.Types.ObjectId;
     title: string;
     description?: string;
     url: string;
     duration?: string;
     thumbnailUrl?: string;
     downloadUrl?: string;
     tags?: string[];
     createdAt: Date;
     updatedAt: Date;
     toObject(): any;
}
