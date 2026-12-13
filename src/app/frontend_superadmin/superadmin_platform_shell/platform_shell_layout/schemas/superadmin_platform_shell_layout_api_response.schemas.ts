import { z } from 'zod';

/** Matches the existing canonical host response envelope without declaring business endpoints. */
export function SuperadminPlatformShellLayoutApiResponseSchema<T extends z.ZodType>(dataSchema: T) {
  return z.discriminatedUnion('success', [
    z.object({
      success: z.literal(true),
      message: z.string(),
      requestId: z.string().uuid(),
      data: dataSchema,
      meta: z.object({
        total: z.number().int().nonnegative(),
        page: z.number().int().positive(),
        limit: z.number().int().positive(),
        totalPages: z.number().int().nonnegative(),
        hasNextPage: z.boolean(),
        hasPrevPage: z.boolean(),
      }).optional(),
    }).passthrough(),
    z.object({
      success: z.literal(false),
      message: z.string(),
      requestId: z.string().uuid(),
      data: z.null(),
      errorCode: z.string(),
      error: z.string().optional(),
      statusCode: z.number().int().min(400).max(599),
      validationErrors: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
    }).passthrough(),
  ]);
}
