import mongoose, { Schema } from 'mongoose';
import { IAdminPreference } from './adminPreference.interface';

const adminPreference = new Schema(
     {
          greeting: { type: String, required: true },
          isShown: { type: Boolean, default: true, index: true },
          leaderboardIsShown: { type: Boolean, default: false, index: true },
     },
     { timestamps: true },
);

export const AdminPreference = mongoose.model<IAdminPreference>('adminPreference', adminPreference);
