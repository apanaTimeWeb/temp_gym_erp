import { describe, expect, it } from 'vitest';

import { ManagerStoreProductsQueryKeys } from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.query_keys';

describe('manager_store query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerStoreProductsQueryKeys.all).toEqual(['manager_store']);
  });

  it('isolates scoped orders and summary keys across tenants and users', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-1' };
    expect(ManagerStoreProductsQueryKeys.orders({ page: '1' }, scopeA)).not.toEqual(
      ManagerStoreProductsQueryKeys.orders({ page: '1' }, scopeB)
    );
    expect(ManagerStoreProductsQueryKeys.summary(scopeA)).not.toEqual(
      ManagerStoreProductsQueryKeys.summary(scopeB)
    );
  });
});
