/**
 * RESPONSIBILITY: Runtime discriminated union validation for standardized ApiResponse<T> envelopes in Broadcasts & Campaigns.
 */
import { z } from 'zod';

const ApiPaginationMetaSchema = z.object({
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

const ApiValidationErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
});

const ApiFailureEnvelopeSchema = z.object({
  success: z.literal(false),
  message: z.string(),
  data: z.null(),
  error: z.string().optional(),
  errorCode: z.string(),
  statusCode: z.number().int(),
  requestId: z.string(),
  validationErrors: z.array(ApiValidationErrorSchema).optional(),
});

export function createSuperadminCommunicationBroadcastsApiResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  const successSchema = z.object({
    success: z.literal(true),
    message: z.string(),
    data: dataSchema,
    meta: ApiPaginationMetaSchema.optional(),
    requestId: z.string(),
  });
  return z.union([successSchema, ApiFailureEnvelopeSchema]);
}
