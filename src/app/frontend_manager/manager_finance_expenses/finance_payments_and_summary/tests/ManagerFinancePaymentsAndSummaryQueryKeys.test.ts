import { describe, expect, it } from 'vitest';

import { ManagerFinancePaymentsAndSummaryQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.query_keys';

describe('manager_finance query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerFinancePaymentsAndSummaryQueryKeys.all).toEqual(['manager_finance']);
  });

  it('isolates payment and summary keys by tenant and user scope', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-a' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-a' };
    expect(ManagerFinancePaymentsAndSummaryQueryKeys.payments({ page: '1' }, scopeA)).not.toEqual(
      ManagerFinancePaymentsAndSummaryQueryKeys.payments({ page: '1' }, scopeB)
    );
    expect(ManagerFinancePaymentsAndSummaryQueryKeys.summary('this_month', '', '', scopeA)).not.toEqual(
      ManagerFinancePaymentsAndSummaryQueryKeys.summary('this_month', '', '', scopeB)
    );
  });
});
