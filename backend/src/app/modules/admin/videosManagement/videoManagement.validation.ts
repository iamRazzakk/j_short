import { z } from 'zod';

export const videoValidation = z.object({
     body: z.object({
          title: z.string().min(3, 'Title must be at least 3 characters long'),
          duration: z.string().min(1, 'Duration is required'),
          equipment: z.array(z.string()).nonempty('Equipment list cannot be empty'),
          videoId: z.string().min(1, 'Video ID is required'),
          libraryId: z.string().min(1, 'Library ID is required'),
          thumbnailUrl: z.string().url('Thumbnail URL must be a valid URL'),
          videoUrl: z.string().url('Video URL must be a valid URL'),
          description: z.string().min(10, 'Description must be at least 10 characters long'),
          uploadedBy: z.string().min(1, 'UploadedBy user ID is required'),
     }),
});
const videoStatusValidation = z.object({
     body: z.object({
          status: z.enum(['active', 'inactive']).refine((val) => ['active', 'inactive'].includes(val), {
               message: 'Status must be either active or inactive',
          }),
     }),
});

export const VideoValidationSchema = { videoValidation, videoStatusValidation };
