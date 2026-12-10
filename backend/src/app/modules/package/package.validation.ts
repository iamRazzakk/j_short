import { z } from 'zod';

const createPackageZodSchema = z.object({
     body: z.object({
          title: z.string({ required_error: 'Title is required' }),
          description: z.string({ required_error: 'Description is required' }),
          price: z
               .union([z.string(), z.number()])
               .transform((val) => (typeof val === 'string' ? parseFloat(val) : val))
               .refine((val) => !isNaN(val) && val >= 0, {
                    message: 'Price must be a valid positive number.',
               }),
          duration: z.enum(['1 month', '3 months', '6 months', '1 year'], {
               required_error: 'Duration is required',
          }),
          paymentType: z.enum(['Monthly', 'Yearly'], {
               required_error: 'Payment type is required',
          }),
          subscriptionType: z.enum(['web', 'app']).optional(),
          discount: z
               .union([z.string(), z.number()])
               .transform((val) => (typeof val === 'string' ? parseFloat(val) : val))
               .optional(),
          productId: z.string().optional(),
          googleProductId: z.string().optional(),
          appleProductId: z.string().optional(),
     }),
});

const updatePackageZodSchema = z.object({
     body: z.object({
          title: z.string().optional(),
          description: z.string().optional(),
          price: z
               .union([z.string(), z.number()])
               .transform((val) => (typeof val === 'string' ? parseFloat(val) : val))
               .refine((val) => !isNaN(val) && val >= 0, {
                    message: 'Price must be a valid positive number.',
               })
               .optional(),
          duration: z.enum(['1 month', '3 months', '6 months', '1 year']).optional(),
          paymentType: z.enum(['Monthly', 'Yearly']).optional(),
          subscriptionType: z.enum(['web', 'app']).optional(),
          discount: z
               .union([z.string(), z.number()])
               .transform((val) => (typeof val === 'string' ? parseFloat(val) : val))
               .optional(),
          status: z.enum(['active', 'inactive']).optional(),
          productId: z.string().optional(),
          googleProductId: z.string().optional(),
          appleProductId: z.string().optional(),
     }),
});

export const PackageValidation = {
     createPackageZodSchema,
     updatePackageZodSchema,
};
