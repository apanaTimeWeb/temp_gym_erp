import { describe, expect, it } from 'vitest';

import { ManagerMaintenanceRequestsQueryKeys } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.query_keys';

describe('manager_maintenance query-key namespace', () => {
  it('uses a stable, feature-specific root and isolates tenant/user scopes', () => {
    expect(ManagerMaintenanceRequestsQueryKeys.all).toEqual(['manager_maintenance']);
    expect(ManagerMaintenanceRequestsQueryKeys.lists({ tenantId: 'gym-a', userId: 'mgr-1' })).toEqual([
      'manager_maintenance',
      'gym-a',
      'mgr-1',
      'list',
    ]);
    expect(ManagerMaintenanceRequestsQueryKeys.details('mt1', { tenantId: 'gym-b', userId: 'mgr-2' })).toEqual([
      'manager_maintenance',
      'gym-b',
      'mgr-2',
      'detail',
      'mt1',
    ]);
  });
});
