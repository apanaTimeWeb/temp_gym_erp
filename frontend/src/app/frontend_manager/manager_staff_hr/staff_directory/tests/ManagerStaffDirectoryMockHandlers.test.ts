// RESPONSIBILITY: Regression tests for staff_directory MSW 201/X-Cache/400/404/409 parity, pagination meta & anti-100x payslip.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API } from '@/app/frontend_manager/manager_staff_hr/staff_directory/config/manager_staff_hr_staff_directory.url_config';
import { MOCK_STAFF } from '@/app/frontend_manager/manager_staff_hr/staff_directory/mocks/fixtures/ManagerStaffDirectoryMockData';
import {
  managerHrHandlers,
  resetManagerStaffDirectoryMockState,
} from '@/app/frontend_manager/manager_staff_hr/staff_directory/mocks/handlers/ManagerStaffDirectoryMockHandlers';
import { printManagerStaffPayrollAndAttendancePayslip } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryExportUtils';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerHrHandlers);
  resetManagerStaffDirectoryMockState();
});
afterEach(() => {
  managerMswServer.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => managerMswServer.close());

describe('ManagerStaffDirectory MSW & anti-100x payslip contract', () => {
  it('returns 201 Created, X-Cache replay header, 409 duplicate email, 400 malformed JSON, and 404 delete unknown', async () => {
    const baseUrl = ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE);
    const key = '11111111-1111-4111-8111-111111111111';
    const payload = { name: 'Asha Verma', email: 'asha.new@example.com', phone: '9988776655', role: 'Trainer', salary: 300000 };

    const created = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(created.status).toBe(201);

    const replay = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const dup = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '22222222-2222-4222-8222-222222222222' }, body: JSON.stringify({ ...payload, email: MOCK_STAFF[0]!.email }) });
    expect(dup.status).toBe(409);

    const malformed = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '33333333-3333-4333-8333-333333333333' }, body: '{bad' });
    expect(malformed.status).toBe(400);

    const missingDel = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_GET_ONE('missing-id')), { method: 'DELETE' });
    expect(missingDel.status).toBe(404);
  });

  it('returns totalPages=0 for empty searches and converts minor-unit payslip amounts once (300000 -> 3,000.00)', async () => {
    const res = await fetch(`${ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE)}?search=NO_SUCH_STAFF_XYZ`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: { staff: unknown[] }; meta: { totalPages: number } };
    expect(json.data.staff).toEqual([]);
    expect(json.meta.totalPages).toBe(0);

    const written: string[] = [];
    vi.spyOn(window, 'open').mockReturnValue({ document: { write: (html: string) => written.push(html), close: vi.fn() } } as unknown as Window);
    printManagerStaffPayrollAndAttendancePayslip({
      id: 'p-1', month: '2026-12', amount: 300000, netPayable: 300000, paidAmount: 0, pendingAmount: 300000,
      status: 'PENDING', deductions: { tds: 0, pf: 0, esi: 0, other: 0 }, staff: { name: 'Asha', role: 'Trainer' },
    });
    const html = written.join('');
    expect(html).toContain('3,000.00');
    expect(html).not.toContain('300000');
  });
});
