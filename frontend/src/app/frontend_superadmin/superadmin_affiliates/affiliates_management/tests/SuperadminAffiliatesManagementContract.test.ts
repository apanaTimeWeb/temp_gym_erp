import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_AFFILIATES_MANAGEMENT_API,
  SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/config/superadmin_affiliates_management.url_config';

describe('affiliates_management strict 1:1 contract', () => {
  it('owns only /superadmin/affiliates endpoints and excludes sibling payout-history APIs', () => {
    expect(SUPERADMIN_AFFILIATES_MANAGEMENT_API.BASE).toBe('/superadmin/affiliates');
    expect(SUPERADMIN_AFFILIATES_MANAGEMENT_API.DETAIL('a 1')).toBe('/superadmin/affiliates/a%201');
    expect(SUPERADMIN_AFFILIATES_MANAGEMENT_API.STATUS('a1')).toBe('/superadmin/affiliates/a1/status');
    expect(SUPERADMIN_AFFILIATES_MANAGEMENT_API.PAY_COMMISSION('a1')).toBe('/superadmin/affiliates/a1/pay');
    expect(SUPERADMIN_AFFILIATES_MANAGEMENT_API).not.toHaveProperty('PAYOUT_HISTORY');
  });

  it('exposes semantic route constants', () => {
    expect(SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES).toEqual({
      MAIN: '/frontend_superadmin/superadmin_affiliates/affiliates_management',
      PAYOUT_HISTORY: '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history',
    });
  });
});
