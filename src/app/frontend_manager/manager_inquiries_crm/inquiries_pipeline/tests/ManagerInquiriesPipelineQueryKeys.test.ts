import { describe, expect, it } from 'vitest';

import { ManagerInquiriesPipelineQueryKeys } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.query_keys';

describe('manager_inquiries query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerInquiriesPipelineQueryKeys.all).toEqual(['manager_inquiries']);
  });

  it('isolates list and stats keys by tenant, branch, and user scope', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-a' };
    const scopeB = { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-a' };
    const scopeBranchB = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-a' };
    expect(ManagerInquiriesPipelineQueryKeys.list({ page: '1' }, scopeA)).not.toEqual(
      ManagerInquiriesPipelineQueryKeys.list({ page: '1' }, scopeB),
    );
    expect(ManagerInquiriesPipelineQueryKeys.list({ page: '1' }, scopeA)).not.toEqual(
      ManagerInquiriesPipelineQueryKeys.list({ page: '1' }, scopeBranchB),
    );
    expect(ManagerInquiriesPipelineQueryKeys.stats({}, scopeA)).not.toEqual(
      ManagerInquiriesPipelineQueryKeys.stats({}, scopeB),
    );
    expect(ManagerInquiriesPipelineQueryKeys.scopedAll({})).toEqual([
      'manager_inquiries',
      'scoped',
      null,
      'all',
      'anon',
    ]);
  });
});
