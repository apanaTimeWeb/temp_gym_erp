import { describe, expect, it } from 'vitest';

import { ManagerExpenseRegisterAndReportingQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.query_keys';

describe('manager_expenses query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerExpenseRegisterAndReportingQueryKeys.all).toEqual(['manager_expenses']);
  });

  it('isolates list, stats, and detail cache entries by normalized tenant, branch, and user scope', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' };
    expect(ManagerExpenseRegisterAndReportingQueryKeys.scopedAll()).toEqual([
      'manager_expenses',
      'scoped',
      'anon-tenant',
      'all',
      'anon',
    ]);
    expect(ManagerExpenseRegisterAndReportingQueryKeys.list({ page: '1' }, scopeA)).not.toEqual(
      ManagerExpenseRegisterAndReportingQueryKeys.list({ page: '1' }, scopeB),
    );
    expect(ManagerExpenseRegisterAndReportingQueryKeys.stats({ range: 'this_month' }, scopeA)).toEqual([
      'manager_expenses',
      'scoped',
      'tenant-1',
      'branch-a',
      'user-1',
      'stats',
      { range: 'this_month' },
    ]);
    expect(ManagerExpenseRegisterAndReportingQueryKeys.detail('exp-1', scopeA)).toEqual([
      'manager_expenses',
      'scoped',
      'tenant-1',
      'branch-a',
      'user-1',
      'detail',
      'exp-1',
    ]);
  });
});
