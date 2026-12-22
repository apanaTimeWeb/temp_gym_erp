import { describe, expect, it } from 'vitest';

import { ManagerBusinessSettingsQueryKeys } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.query_keys';

describe('manager_settings query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerBusinessSettingsQueryKeys.all).toEqual(['manager_settings']);
  });

  it('scopes cache entries by tenant, branch, and user identity', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' };
    expect(ManagerBusinessSettingsQueryKeys.scopedAll(scopeA)).not.toEqual(
      ManagerBusinessSettingsQueryKeys.scopedAll(scopeB),
    );
    expect(ManagerBusinessSettingsQueryKeys.current(scopeA)).toEqual([
      'manager_settings',
      'scoped',
      'tenant-1',
      'branch-a',
      'user-1',
      'current',
    ]);
  });
});
