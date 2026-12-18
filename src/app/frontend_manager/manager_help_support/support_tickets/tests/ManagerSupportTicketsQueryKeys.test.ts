import { describe, expect, it } from 'vitest';
import { ManagerSupportTicketsQueryKeys } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.query_keys';

describe('manager_support_tickets query keys', () => {
  it('preserves the stable root namespace and isolates caches by tenant/user scope', () => {
    expect(ManagerSupportTicketsQueryKeys.all).toEqual(['manager', 'support-tickets']);
    const scopeA = { tenantId: 'tenant-a', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-b', userId: 'user-1' };
    expect(ManagerSupportTicketsQueryKeys.list('OPEN', 'ALL', scopeA)).not.toEqual(
      ManagerSupportTicketsQueryKeys.list('OPEN', 'ALL', scopeB),
    );
    expect(ManagerSupportTicketsQueryKeys.kpis(scopeA)).not.toEqual(
      ManagerSupportTicketsQueryKeys.kpis(scopeB),
    );
  });
});
