import { describe, expect, it } from 'vitest';
import { ManagerSupportTicketsQueryKeys } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.query_keys';

describe('manager_support_tickets query keys', () => {
  it('preserves the stable root namespace and isolates caches by tenant, branch, and user scope', () => {
    expect(ManagerSupportTicketsQueryKeys.all).toEqual(['manager', 'support-tickets']);
    const scopeA = { tenantId: 'tenant-a', branchId: 'branch-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-b', branchId: 'branch-1', userId: 'user-1' };
    const scopeBranchB = { tenantId: 'tenant-a', branchId: 'branch-2', userId: 'user-1' };
    expect(ManagerSupportTicketsQueryKeys.list('OPEN', 'ALL', scopeA)).not.toEqual(
      ManagerSupportTicketsQueryKeys.list('OPEN', 'ALL', scopeB),
    );
    expect(ManagerSupportTicketsQueryKeys.list('OPEN', 'ALL', scopeA)).not.toEqual(
      ManagerSupportTicketsQueryKeys.list('OPEN', 'ALL', scopeBranchB),
    );
    expect(ManagerSupportTicketsQueryKeys.kpis(scopeA)).not.toEqual(
      ManagerSupportTicketsQueryKeys.kpis(scopeB),
    );
    expect(ManagerSupportTicketsQueryKeys.scopedAll({})).toEqual([
      'manager',
      'support-tickets',
      'scoped',
      null,
      'all',
      'anon',
    ]);
  });
});
