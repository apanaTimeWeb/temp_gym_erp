import { delay, http, HttpResponse } from 'msw';

import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/config/superadmin_affiliates_payout_history.url_config';
import { SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import { MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/mocks/fixtures/SuperadminAffiliatesPayoutHistoryTableMockFixtures';

import type { AffiliatePayoutRecord } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';
import type { ApiResponse } from '@/lib/api';

// RESPONSIBILITY: Owns isolated MSW handlers strictly matching the 1:1 affiliates_payout_history GET endpoint.

let mockPayoutHistory: AffiliatePayoutRecord[] = [...MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY];

export function resetSuperadminAffiliatesMockState(): void {
  mockPayoutHistory = [...MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY];
}

export const superadminAffiliatesHandlers = [
  http.get('*' + SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API.PAYOUT_HISTORY, async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    const requestedPage = Number(url.searchParams.get('page'));
    const requestedLimit = Number(url.searchParams.get('limit'));
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 100) : 10;
    const search = url.searchParams.get('search')?.toLowerCase().trim() || '';
    const status = url.searchParams.get('status') || '';

    let filtered = [...mockPayoutHistory];
    if (search) {
      filtered = filtered.filter(
        (record) =>
          record.affiliateName.toLowerCase().includes(search) ||
          record.affiliateId.toLowerCase().includes(search) ||
          record.referenceId.toLowerCase().includes(search),
      );
    }
    if (status && status !== SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER) {
      filtered = filtered.filter((record) => record.status === status);
    }

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const paginated = filtered.slice((page - 1) * limit, page * limit);

    return HttpResponse.json<ApiResponse<AffiliatePayoutRecord[]>>({
      success: true,
      message: 'Affiliate payout history loaded',
      data: paginated,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      requestId: crypto.randomUUID(),
    });
  }),
];
