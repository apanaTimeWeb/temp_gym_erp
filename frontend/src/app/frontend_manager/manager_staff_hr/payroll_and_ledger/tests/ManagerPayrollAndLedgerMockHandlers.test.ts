// RESPONSIBILITY: Regression tests for payroll_and_ledger MSW 201/X-Cache/400/404 parity, pagination meta & anti-100x payslip formatting.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/config/manager_staff_hr_payroll_and_ledger.url_config';
import { MOCK_PAYROLLS, MOCK_STAFF } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/mocks/fixtures/ManagerPayrollAndLedgerMockData';
import { managerHrHandlers, resetManagerPayrollAndLedgerMockState } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/mocks/handlers/ManagerPayrollAndLedgerMockHandlers';
import { printManagerStaffPayrollAndAttendancePayslip } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerStaffPayrollAndAttendanceExportUtils';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerHrHandlers);
  resetManagerPayrollAndLedgerMockState();
});
afterEach(() => {
  managerMswServer.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => managerMswServer.close());

describe('ManagerPayrollAndLedger MSW & anti-100x payslip contract', () => {
  it('returns 201 Created, X-Cache replay header, 404 unknown staff, 400 malformed JSON, and resets PAID->PENDING', async () => {
    const createUrl = ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.PAYROLLS_BASE);
    const key = '55555555-5555-4555-8555-555555555555';
    const payload = { staffId: MOCK_STAFF[1]!.id, month: '2027-06', amount: 300000, netPayable: 300000, paidAmount: 0 };

    const created = await fetch(createUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(created.status).toBe(201);

    const replay = await fetch(createUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const unknown = await fetch(createUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '66666666-6666-4666-8666-666666666666' }, body: JSON.stringify({ ...payload, staffId: 'does-not-exist' }) });
    expect(unknown.status).toBe(404);

    const malformed = await fetch(createUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '77777777-7777-4777-8777-777777777777' }, body: '{oops' });
    expect(malformed.status).toBe(400);

    const overpaid = await fetch(createUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '88888888-8888-4888-8888-888888888888' }, body: JSON.stringify({ ...payload, paidAmount: 400000 }) });
    expect(overpaid.status).toBe(400);

    const statusUrl = ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.PAYROLL_STATUS_UPDATE(MOCK_PAYROLLS[0]!.id));
    const resetRes = await fetch(statusUrl, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '99999999-9999-4999-8999-999999999999' }, body: JSON.stringify({ status: 'PENDING' }) });
    expect(resetRes.status).toBe(200);
    const resetJson = (await resetRes.json()) as { data: { paidAmount: number; pendingAmount: number; status: string } };
    expect(resetJson.data.paidAmount).toBe(0);
    expect(resetJson.data.pendingAmount).toBe(MOCK_PAYROLLS[0]!.netPayable);
    expect(resetJson.data.status).toBe('PENDING');
  });

  it('formats minor-unit payroll amounts to major currency once on printable payslips (300000 -> 3,000.00)', () => {
    const written: string[] = [];
    const fakeWindow = {
      opener: {} as unknown,
      document: { write: (html: string) => written.push(html), close: vi.fn() },
    };
    vi.spyOn(window, 'open').mockReturnValue(fakeWindow as unknown as Window);

    printManagerStaffPayrollAndAttendancePayslip({
      id: 'p-1',
      month: '2026-12',
      amount: 300000,
      netPayable: 300000,
      paidAmount: 100000,
      pendingAmount: 200000,
      status: 'PARTIAL',
      deductions: { tds: 0, pf: 0, esi: 0, other: 0 },
      staff: { name: 'Rohan', role: 'Trainer' },
    });

    const html = written.join('');
    expect(html).toContain('3,000.00');
    expect(html).toContain('1,000.00');
    expect(html).not.toContain('300000');
  });

  it('emits canonical pagination meta with totalPages=0 for empty payroll queries', async () => {
    const res = await fetch(`${ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.PAYROLLS_BASE)}?search=NO_SUCH_STAFF_XYZ`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: { payrolls: unknown[]; total: number }; meta: { totalPages: number } };
    expect(json.data.payrolls).toEqual([]);
    expect(json.meta.totalPages).toBe(0);
  });
});
