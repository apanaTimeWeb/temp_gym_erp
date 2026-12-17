/** Boundary response schema for Superadmin Affiliates Payout History endpoints. */
import { z } from 'zod';

import { AffiliatePayoutRecordSchema } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/schemas/superadmin_affiliates_payout_history_types.schemas';

export const SuperadminAffiliatesPayoutHistoryDataSchema = z.array(AffiliatePayoutRecordSchema);
