// RESPONSIBILITY: Verifies PayrollAndLedgerMain shares UI state so table actions open the payroll and payment modals.
import { HttpResponse, http } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-1', branchId: null },
  }),
}));
import { MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/config/manager_staff_hr_payroll_and_ledger.url_config';
import { managerHrHandlers, resetManagerPayrollAndLedgerMockState } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/mocks/handlers/ManagerPayrollAndLedgerMockHandlers';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import PayrollAndLedgerMain from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerMain';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerHrHandlers);
  resetManagerPayrollAndLedgerMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('PayrollAndLedgerMain shared modal actions', () => {
  it('opens the Disburse Payroll modal from Add Payroll and the Pay Salary modal from a pending payroll row', async () => {
    // Staff Directory shares the staff endpoint; exercise the payroll owner's contract.
    managerMswServer.use(...managerHrHandlers);
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <PayrollAndLedgerMain />
      </ManagerMocksTestProviders>,
    );

    const addPayrollBtn = await screen.findByTestId('manager_hr-manager-hr-payroll-table-button-add-payroll');
    await user.click(addPayrollBtn);
    expect(await screen.findByRole('dialog', { name: /Disburse Payroll/i })).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_hr-manager-hr-payroll-modal-close-1'));

    const paySalaryButtons = await screen.findAllByTestId('manager_hr-hr-managerhrpayrolltable-button-payslip');
    await user.click(paySalaryButtons[0]!);
    expect(await screen.findByRole('dialog', { name: /Pay Salary/i })).toBeInTheDocument();
  });

  it('surfaces backend 500 error in payroll table and recovers cleanly on Retry', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.PAYROLLS_BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, message: 'Payroll query failure', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Payrolls fetched',
          data: { payrolls: [], total: 0 },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <PayrollAndLedgerMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager_hr-payroll-table-error')).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByTestId('manager_hr-payroll-table-retry'));
    expect(await screen.findByTestId('manager_hr-payroll-empty-state')).toBeInTheDocument();
  });

  it('supports Clear Filters recovery when search returns no payroll records', async () => {
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <PayrollAndLedgerMain />
      </ManagerMocksTestProviders>,
    );

    const searchInput = await screen.findByLabelText('Search staff...');
    await user.type(searchInput, 'ZZZ-NON-EXISTENT-STAFF', { delay: 1 });

    const clearBtn = await screen.findByTestId('manager_hr-payroll-empty-clear-filters');
    await user.click(clearBtn);

    expect(searchInput).toHaveValue('');
    expect(await screen.findAllByTestId('manager_hr-hr-managerhrpayrolltable-button-payslip')).not.toHaveLength(0);
  }, 15000);

  it('reuses identical Idempotency-Key across retry of salary payment failure', async () => {
    const user = userEvent.setup();
    const capturedKeys: string[] = [];
    let attempt = 0;

    managerMswServer.use(
      http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.PAYROLLS_BASE}/:id`), async ({ request, params }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            { success: false, message: 'Gateway timeout during salary payout', data: null, errorCode: 'GATEWAY_TIMEOUT', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Salary payment recorded',
          data: {
            id: String(params.id),
            staffId: 'stf-1',
            month: '2026-06',
            amount: 2500000,
            netPayable: 2500000,
            paidAmount: 2500000,
            pendingAmount: 0,
            deductions: { tds: 0, pf: 0, esi: 0, other: 0 },
            status: 'Paid',
            paidAt: '2026-06-15T10:00:00.000Z',
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <PayrollAndLedgerMain />
      </ManagerMocksTestProviders>,
    );

    const paySalaryButtons = await screen.findAllByTestId('manager_hr-hr-managerhrpayrolltable-button-payslip');
    await user.click(paySalaryButtons[0]!);

    const submitBtn = await screen.findByTestId('manager_hr-manager-hr-payment-modal-button-submit');
    await user.click(submitBtn);
    const confirm1 = await screen.findByRole('dialog', { name: /Confirm Salary Payment/i });
    const btns1 = within(confirm1).getAllByRole('button');
    await user.click(btns1[btns1.length - 1]);

    expect((await screen.findAllByText('Gateway timeout during salary payout')).length).toBeGreaterThan(0);
    await user.click(submitBtn);
    const confirm2 = await screen.findByRole('dialog', { name: /Confirm Salary Payment/i });
    const btns2 = within(confirm2).getAllByRole('button');
    await user.click(btns2[btns2.length - 1]);

    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Pay Salary/i })).not.toBeInTheDocument());
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0].length).toBeGreaterThan(0);
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
  });
});
