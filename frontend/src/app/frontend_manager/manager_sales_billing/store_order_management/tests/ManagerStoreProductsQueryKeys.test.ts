import { describe, expect, it } from 'vitest';

import {
  isSameStoreOrderScope,
  ManagerStoreProductsQueryKeys,
} from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.query_keys';

describe('manager_store query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerStoreProductsQueryKeys.all).toEqual(['manager_store']);
  });

  it('normalizes missing branchId to all in scopedAll and orders keys', () => {
    const scope = { tenantId: 'tenant-1', userId: 'user-1' };
    expect(ManagerStoreProductsQueryKeys.scopedAll(scope)).toEqual([
      'manager_store',
      'tenant-1',
      'all',
      'user-1',
    ]);
    expect(ManagerStoreProductsQueryKeys.orders({ page: '1' }, scope)).toEqual([
      'manager_store',
      'tenant-1',
      'all',
      'user-1',
      'orders',
      { page: '1' },
    ]);
  });

  it('isolates scoped orders and summary keys across tenants, branches, and users', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-1' };
    const scopeC = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' };
    const scopeD = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-2' };
    const keyA = ManagerStoreProductsQueryKeys.orders({ page: '1' }, scopeA);
    expect(keyA).not.toEqual(ManagerStoreProductsQueryKeys.orders({ page: '1' }, scopeB));
    expect(keyA).not.toEqual(ManagerStoreProductsQueryKeys.orders({ page: '1' }, scopeC));
    expect(keyA).not.toEqual(ManagerStoreProductsQueryKeys.orders({ page: '1' }, scopeD));
    expect(ManagerStoreProductsQueryKeys.summary(scopeA)).not.toEqual(
      ManagerStoreProductsQueryKeys.summary(scopeB),
    );
  });

  it('guards placeholderData scope equality with isSameStoreOrderScope', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const keyA = ManagerStoreProductsQueryKeys.orders({ page: '1' }, scopeA);
    expect(isSameStoreOrderScope(keyA, scopeA)).toBe(true);
    expect(isSameStoreOrderScope(keyA, { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' })).toBe(false);
    expect(isSameStoreOrderScope(keyA, { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-1' })).toBe(false);
    expect(isSameStoreOrderScope(undefined, scopeA)).toBe(false);
  });
});
