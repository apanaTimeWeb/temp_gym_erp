import { z } from 'zod';

/**
 * RESPONSIBILITY: Runtime validation schema for Tenant Health report records.
 */
export const TenantHealthScoreSchema = z.object({
  id: z.string(),
  gymName: z.string(),
  plan: z.string(),
  score: z.number().min(0).max(100),
  grade: z.enum(['A', 'B', 'C', 'D', 'F']),
  memberCount: z.number().int().nonnegative(),
  lastLogin: z.string(),
  paymentHealth: z.enum(['GOOD', 'AT_RISK', 'OVERDUE']),
  featureUsage: z.number().min(0).max(100),
  supportTickets: z.number().int().nonnegative(),
});
