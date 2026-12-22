/** Runtime domain schemas strictly scoped to affiliate payout history records. */
import { z } from 'zod';

export const AffiliatePayoutMethodSchema = z.enum(['BANK_TRANSFER', 'PAYPAL']);
export const AffiliatePayoutStatusSchema = z.enum(['PENDING', 'COMPLETED']);

export const AffiliatePayoutRecordSchema = z.object({
  id: z.string(),
  affiliateId: z.string(),
  affiliateName: z.string(),
  amount: z.number(),
  currency: z.string(),
  method: AffiliatePayoutMethodSchema,
  referenceId: z.string(),
  status: AffiliatePayoutStatusSchema,
  paidAt: z.string(),
});
