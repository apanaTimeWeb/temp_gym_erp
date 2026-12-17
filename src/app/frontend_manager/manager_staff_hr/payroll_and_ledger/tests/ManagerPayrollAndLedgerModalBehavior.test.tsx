// RESPONSIBILITY: Verifies PayrollAndLedgerMain shares UI state so table actions open the payroll and payment modals.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerHrHandlers } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/mocks/handlers/ManagerPayrollAndLedgerMockHandlers';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import PayrollAndLedgerMain from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerMain';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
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
});
