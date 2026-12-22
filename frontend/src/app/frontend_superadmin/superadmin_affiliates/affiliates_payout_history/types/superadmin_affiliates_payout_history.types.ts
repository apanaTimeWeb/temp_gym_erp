// RESPONSIBILITY: Defines payout history domain contracts inferred from canonical Zod schemas.
import type { infer as ZodInfer } from 'zod';

import { SUPERADMIN_AFFILIATE_PAYOUT_STATUS_FILTERS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import {
  AffiliatePayoutMethodSchema,
  AffiliatePayoutRecordSchema,
  AffiliatePayoutStatusSchema,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/schemas/superadmin_affiliates_payout_history_types.schemas';

export type AffiliatePayoutRecord = ZodInfer<typeof AffiliatePayoutRecordSchema>;
export type AffiliatePayoutStatus = ZodInfer<typeof AffiliatePayoutStatusSchema>;
export type AffiliatePayoutMethod = ZodInfer<typeof AffiliatePayoutMethodSchema>;
export type AffiliatePayoutStatusFilter = (typeof SUPERADMIN_AFFILIATE_PAYOUT_STATUS_FILTERS)[number];
