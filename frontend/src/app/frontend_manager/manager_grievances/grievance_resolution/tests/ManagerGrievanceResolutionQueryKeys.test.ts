import { describe, expect, it } from 'vitest';

import { ManagerGrievanceResolutionQueryKeys } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.query_keys';

describe('manager_grievance query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerGrievanceResolutionQueryKeys.all).toEqual(['manager_grievance']);
  });

  it('isolates list and detail keys by tenant, branch, and user scope', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-a' };
    const scopeB = { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-a' };
    const scopeBranchB = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-a' };
    expect(ManagerGrievanceResolutionQueryKeys.lists(scopeA)).not.toEqual(ManagerGrievanceResolutionQueryKeys.lists(scopeB));
    expect(ManagerGrievanceResolutionQueryKeys.lists(scopeA)).not.toEqual(ManagerGrievanceResolutionQueryKeys.lists(scopeBranchB));
    expect(ManagerGrievanceResolutionQueryKeys.detail('gt1', scopeA)).not.toEqual(ManagerGrievanceResolutionQueryKeys.detail('gt1', scopeB));
    expect(ManagerGrievanceResolutionQueryKeys.scopedAll({})).toEqual(['manager_grievance', 'scoped', null, 'all', 'anon']);
  });
});
