import { describe, expect, it } from 'vitest';

import {
  isSameMembershipLifecycleScope,
  ManagerMembershipLifecycleQueryKeys,
} from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';

describe('manager_plans query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerMembershipLifecycleQueryKeys.all).toEqual(['manager_plans']);
  });

  it('isolates scoped list and membership overview keys across tenants, branches, and users', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-1' };
    expect(ManagerMembershipLifecycleQueryKeys.list({ page: '1' }, scopeA)).toEqual([
      'manager_plans',
      'tenant-1',
      'all',
      'user-1',
      'list',
      { page: '1' },
    ]);
    expect(ManagerMembershipLifecycleQueryKeys.list({ page: '1' }, scopeA)).not.toEqual(
      ManagerMembershipLifecycleQueryKeys.list({ page: '1' }, scopeB),
    );
    expect(ManagerMembershipLifecycleQueryKeys.membershipOverview({ tenantId: 'tenant-1', branchId: 'br-2', userId: 'user-1' })).toEqual([
      'manager_plans',
      'tenant-1',
      'br-2',
      'user-1',
      'membership-overview',
    ]);
    expect(isSameMembershipLifecycleScope(['manager_plans', 'tenant-1', 'all', 'user-1', 'list', {}], scopeA)).toBe(true);
    expect(isSameMembershipLifecycleScope(['manager_plans', 'tenant-2', 'all', 'user-1', 'list', {}], scopeA)).toBe(false);
    expect(isSameMembershipLifecycleScope(undefined, scopeA)).toBe(false);
  });
});
