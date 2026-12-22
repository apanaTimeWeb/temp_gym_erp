import { StatusCodes } from 'http-status-codes';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/schemas/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureApiResponseSchema';

const schema = TrainerInfrastructureApiResponseSchema(z.object({ id: z.string() }));
const requestId = 'request-validation-1';

describe('canonical coaching_diet_library_and_assignments ApiResponse envelope', () => {
  it('accepts verified success shape with typed data and request identity', () => {
    expect(schema.parse({ success: true, requestId, message: 'ok', data: { id: 'a' } }).success).toBe(true);
  });
  it('accepts structured failure with required code and status', () => {
    expect(schema.parse({ success: false, requestId, message: 'invalid', data: null, error: 'Unprocessable Entity', errorCode: 'INVALID', statusCode: StatusCodes.UNPROCESSABLE_ENTITY }).success).toBe(false);
  });
  it('rejects requestId omission, missing failure code, and ambiguous boolean success', () => {
    expect(schema.safeParse({ success: true, message: 'ok', data: { id: 'a' } }).success).toBe(false);
    expect(schema.safeParse({ success: false, requestId, message: 'invalid', data: null, statusCode: StatusCodes.UNPROCESSABLE_ENTITY }).success).toBe(false);
    expect(schema.safeParse({ success: 1, requestId, message: 'ok', data: { id: 'a' } }).success).toBe(false);
    expect(schema.safeParse({ success: true, requestId, message: 'ok', data: null }).success).toBe(false);
  });
});
