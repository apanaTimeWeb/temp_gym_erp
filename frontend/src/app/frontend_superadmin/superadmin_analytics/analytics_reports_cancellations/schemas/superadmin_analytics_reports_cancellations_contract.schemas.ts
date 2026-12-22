/** Runtime boundary schema strictly scoped to Superadmin Cancellations Reports. */
import { z } from 'zod';

export const CancellationsRecordSchema = z.object({
  id: z.string(),
  gymName: z.string(),
  ownerName: z.string(),
  plan: z.string(),
  cancelledAt: z.string(),
  reason: z.string(),
  mrr: z.number().int(),
  daysActive: z.number().int().nonnegative(),
});

export const SuperadminAnalyticsReportsCancellationsListDataSchema = z.array(CancellationsRecordSchema);
