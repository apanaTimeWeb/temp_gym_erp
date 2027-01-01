// RESPONSIBILITY: Regression tests for MSW envelope parity, structuredClone safety, money formatting, and empty expiryDate Zod schema.
import { describe, it, expect, beforeAll, afterAll, afterEach, beforeEach } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerSalesOverviewApi } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.api';
import { resetManagerSalesOverviewMockScenarioState } from '@/app/frontend_manager/manager_sales_billing/sales_overview/mocks/handlers/ManagerSalesOverviewMockHandlers';
import { managerSalesAllMembershipsSchema } from '@/app/frontend_manager/manager_sales_billing/sales_overview/schemas/manager_sales_overview.schemas';
import { ManagerSalesOverviewFormatMinorDecimal, ManagerSalesOverviewMinorToMajor } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewFormatters';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerSalesOverviewMockScenarioState());
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerSalesOverviewMockHandlers & contract regressions', () => {
  it('returns canonical PaginationMeta with totalPages=0 on EMPTY and clones fixtures cleanly', async () => {
    const empty = await ManagerSalesOverviewApi.fetchPendingPayments({ scenario: 'EMPTY' });
    expect(empty.success).toBe(true);
    if (!empty.success) return;
    expect(empty.data.members).toEqual([]);
    expect(empty.data.total).toBe(0);
    expect(empty.data.totalCount).toBe(0);
    expect(empty.meta?.totalPages).toBe(0);

    const first = await ManagerSalesOverviewApi.fetchAllMemberships({ page: '1', limit: '2' });
    expect(first.success).toBe(true);
    if (!first.success) return;
    expect(first.data.members).toHaveLength(2);
    expect(first.data.members[0]?.plan?.tier).toBe('GOLD');
    expect(first.data.members[0]?.status).toBe('ACTIVE');
    first.data.members[0]!.name = 'MUTATED';

    const second = await ManagerSalesOverviewApi.fetchAllMemberships({ page: '1', limit: '2' });
    expect(second.success).toBe(true);
    if (!second.success) return;
    expect(second.data.members[0]?.name).not.toBe('MUTATED');
  });

  it('converts minor units accurately for charts and CSV exports and accepts empty expiryDate', () => {
    expect(ManagerSalesOverviewMinorToMajor(6500000, 'INR')).toBe(65000);
    expect(ManagerSalesOverviewFormatMinorDecimal(300000, 'INR')).toBe('3000.00');
    expect(ManagerSalesOverviewFormatMinorDecimal(1234, 'JPY')).toBe('1234');
    expect(ManagerSalesOverviewFormatMinorDecimal(12345, 'KWD')).toBe('12.345');

    const parsed = managerSalesAllMembershipsSchema.safeParse({
      members: [{ id: 'm1', name: 'No Sub Member', expiryDate: '', status: 'INACTIVE' }],
      total: 1,
    });
    expect(parsed.success).toBe(true);
  });
});
