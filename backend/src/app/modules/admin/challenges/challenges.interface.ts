import mongoose from 'mongoose';

export interface IChallenge {
     title: string;
     serial: number;
     challengeId: mongoose.Types.ObjectId;
     challengeName: string;
     duration: string;
     libraryId: string;
     videoId: string;
     thumbnailUrl: string;
     videoUrl: string;
     downloadUrl: string;
     description: string;
     publishAt: Date;
     status: 'active' | 'inactive';
     comments: mongoose.Types.ObjectId[];
}
export type VideoIdInput = string | mongoose.Types.ObjectId | (string | mongoose.Types.ObjectId)[];

export interface IChallengeCategory {
     _id: mongoose.Types.ObjectId;
     name: string;
     description?: string;
     videoCount?: number;
     isActive?: boolean;
     createdAt?: Date;
     updatedAt?: Date;
}
