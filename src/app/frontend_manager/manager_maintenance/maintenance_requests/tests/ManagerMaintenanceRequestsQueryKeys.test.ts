import { describe, expect, it } from 'vitest';

import {
  isSameMaintenanceScope,
  ManagerMaintenanceRequestsQueryKeys,
} from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.query_keys';

describe('manager_maintenance query-key namespace', () => {
  it('uses a stable, feature-specific root and isolates tenant/branch/user scopes', () => {
    expect(ManagerMaintenanceRequestsQueryKeys.all).toEqual(['manager_maintenance']);
    expect(ManagerMaintenanceRequestsQueryKeys.lists({ tenantId: 'gym-a', userId: 'mgr-1' })).toEqual([
      'manager_maintenance',
      'gym-a',
      'all',
      'mgr-1',
      'list',
    ]);
    expect(
      ManagerMaintenanceRequestsQueryKeys.details('mt1', {
        tenantId: 'gym-b',
        branchId: 'branch-2',
        userId: 'mgr-2',
      }),
    ).toEqual([
      'manager_maintenance',
      'gym-b',
      'branch-2',
      'mgr-2',
      'detail',
      'mt1',
    ]);
  });

  it('matches only identical tenant/branch/user scopes', () => {
    const key = ManagerMaintenanceRequestsQueryKeys.lists({ tenantId: 'gym-a', branchId: 'branch-1', userId: 'mgr-1' });
    expect(isSameMaintenanceScope(key, { tenantId: 'gym-a', branchId: 'branch-1', userId: 'mgr-1' })).toBe(true);
    expect(isSameMaintenanceScope(key, { tenantId: 'gym-a', branchId: 'branch-2', userId: 'mgr-1' })).toBe(false);
    expect(isSameMaintenanceScope(key, { tenantId: 'gym-b', branchId: 'branch-1', userId: 'mgr-1' })).toBe(false);
    expect(isSameMaintenanceScope(undefined, { tenantId: 'gym-a', branchId: 'branch-1', userId: 'mgr-1' })).toBe(false);
  });
});
