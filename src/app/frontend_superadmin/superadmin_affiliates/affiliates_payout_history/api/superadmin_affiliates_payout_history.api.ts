import { superadminAffiliatesPayoutHistoryApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history_api_fetch.api';
import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/config/superadmin_affiliates_payout_history.url_config';
import { SuperadminAffiliatesPayoutHistoryDataSchema } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/schemas/superadmin_affiliates_payout_history_api.schemas';

import type { AffiliatePayoutRecord } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';

/**
 * @description Owns strictly 1:1 HTTP read contract for Superadmin Affiliates Payout History.
 * @dependencies Uses centralized URL config and Zod response boundary validation.
 * @edge-case Passes explicit URL query parameters when filtering or paginating payout history records.
 */
export const affiliatesPayoutHistoryApi = {
  fetchPayoutHistory: (params?: Record<string, string>) => {
    const query = params && Object.keys(params).length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
    return apiFetch<AffiliatePayoutRecord[]>(
      `${SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API.PAYOUT_HISTORY}${query}`,
      {
        method: 'GET',
        dataSchema: SuperadminAffiliatesPayoutHistoryDataSchema,
      },
    );
  },
};
