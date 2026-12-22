import { describe, expect, it } from 'vitest';

import { ManagerProfileAndSecurityQueryKeys } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.query_keys';

describe('manager_profile query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerProfileAndSecurityQueryKeys.all).toEqual(['manager_profile']);
  });

  it('isolates profile cache keys by normalized tenant, branch, and user scope', () => {
    expect(ManagerProfileAndSecurityQueryKeys.current()).toEqual([
      'manager_profile',
      'scoped',
      'anon-tenant',
      'all',
      'anon',
      'current',
    ]);
    expect(
      ManagerProfileAndSecurityQueryKeys.current({ tenantId: 't-1', branchId: 'b-1', userId: 'u-1' }),
    ).toEqual(['manager_profile', 'scoped', 't-1', 'b-1', 'u-1', 'current']);
    expect(
      ManagerProfileAndSecurityQueryKeys.current({ tenantId: 't-1', branchId: 'b-2', userId: 'u-1' }),
    ).not.toEqual(
      ManagerProfileAndSecurityQueryKeys.current({ tenantId: 't-1', branchId: 'b-1', userId: 'u-1' }),
    );
  });
});
