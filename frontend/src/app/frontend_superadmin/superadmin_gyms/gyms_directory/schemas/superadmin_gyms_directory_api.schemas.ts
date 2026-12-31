/**
 * RESPONSIBILITY: Owns runtime validation schemas for Superadmin Gyms API response fragments.
 * AI BOUNDARY: API response validation only; no transport orchestration or UI state.
 */
import { z } from 'zod';

export const SuperadminGymsImpersonateTokenSchema = z.object({
  token: z.string().min(1),
  impersonationSessionId: z.string().optional(),
  gymId: z.string().optional(),
  gymName: z.string().optional(),
  gymCode: z.string().optional(),
  expiresAt: z.string().optional(),
});
export const SuperadminGymsDownloadResponseSchema = z.object({ downloadUrl: z.string() });
export const SuperadminGymsEmptyResponseSchema = z.union([z.null(), z.undefined(), z.object({}).passthrough()]);
export const SuperadminGymsNullResponseSchema = z.union([
  z.null(),
  z.object({
    restored: z.boolean(),
    cookiesRestored: z.boolean().optional(),
    impersonationSessionId: z.string().nullable().optional(),
    endedAt: z.string().optional(),
  }),
]);
