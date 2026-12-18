import { describe, expect, it } from 'vitest';

import { ManagerSalesOverviewQueryKeys } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.query_keys';

describe('manager_sales query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerSalesOverviewQueryKeys.all).toEqual(['manager_sales']);
  });

  it('isolates scoped sales query keys across tenants and users', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-1' };
    expect(ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scopeA)).not.toEqual(
      ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scopeB)
    );
    expect(ManagerSalesOverviewQueryKeys.allMemberships({ page: '1' }, scopeA)).not.toEqual(
      ManagerSalesOverviewQueryKeys.allMemberships({ page: '1' }, scopeB)
    );
  });
});
