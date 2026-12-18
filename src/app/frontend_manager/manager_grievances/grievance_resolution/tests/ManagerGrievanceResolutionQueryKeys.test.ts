import { describe, expect, it } from 'vitest';

import { ManagerGrievanceResolutionQueryKeys } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.query_keys';

describe('manager_grievance query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerGrievanceResolutionQueryKeys.all).toEqual(['manager_grievance']);
  });

  it('isolates list and detail keys by tenant and user scope', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-a' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-a' };
    expect(ManagerGrievanceResolutionQueryKeys.lists(scopeA)).not.toEqual(ManagerGrievanceResolutionQueryKeys.lists(scopeB));
    expect(ManagerGrievanceResolutionQueryKeys.detail('gt1', scopeA)).not.toEqual(ManagerGrievanceResolutionQueryKeys.detail('gt1', scopeB));
  });
});
