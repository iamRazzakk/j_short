import mongoose, { Document, Types } from 'mongoose';

export interface IComments extends Document {
     commentCreatorId: Types.ObjectId;
     videoId: Types.ObjectId;
     content: string;
     type: string;
     challengeId?: Types.ObjectId;
     likes: number;
     likedBy: Types.ObjectId[];
     replies: mongoose.Schema.Types.ObjectId[];
     depth: number;
     parentId?: Types.ObjectId;
}
