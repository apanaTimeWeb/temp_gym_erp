import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';

/**
 * @description Validates the canonical ApiResponse envelope for account_profile_overview.
 * @dependencies Zod, http-status-codes, and the caller-supplied feature data schema.
 * @edge-case Success always carries data and requestId; failures always carry null data and traceable diagnostics.
 */
export function SuperadminAccountProfileOverviewApiResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.discriminatedUnion('success', [
    z.object({
      success: z.literal(true),
      message: z.string(),
      data: dataSchema,
      requestId: z.string().min(1),
    }).passthrough(),
    z.object({
      success: z.literal(false),
      message: z.string(),
      data: z.null(),
      error: z.string().optional(),
      errorCode: z.string().min(1),
      statusCode: z.number().int().min(StatusCodes.BAD_REQUEST).max(599),
      requestId: z.string().min(1),
      validationErrors: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
    }).passthrough(),
  ]);
}
