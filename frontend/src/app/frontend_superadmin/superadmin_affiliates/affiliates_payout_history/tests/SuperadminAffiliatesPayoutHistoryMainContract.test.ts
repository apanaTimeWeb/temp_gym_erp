import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API,
  SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/config/superadmin_affiliates_payout_history.url_config';

describe('affiliates_payout_history strict 1:1 backend contract', () => {
  it('owns only /api/v1/superadmin/affiliates/payout-history and excludes sibling affiliate CRUD endpoints', () => {
    expect(SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API).toEqual({
      PAYOUT_HISTORY: '/api/v1/superadmin/affiliates/payout-history',
    });
    expect(SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API).not.toHaveProperty('LIST');
    expect(SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API).not.toHaveProperty('PAY_COMMISSION');
  });

  it('exposes canonical routes for payout history and sibling navigation', () => {
    expect(SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES).toEqual({
      MAIN: '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history',
      AFFILIATES_MANAGEMENT: '/frontend_superadmin/superadmin_affiliates/affiliates_management',
    });
  });
});
