// RESPONSIBILITY: Contract, RBAC/idempotency metadata, event registry, and pure domain tests for payroll-and-ledger.
// FLOW: Jest -> verifies @Roles, @Idempotent, 8 harness states, balanced ledger mapping, and CHECK invariants.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { MANAGER_PAYROLL_LEDGER_EVENTS } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger-events.constants';
import { ManagerPayrollAndLedgerCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-command.controller';
import { ManagerPayrollAndLedgerQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-query.controller';
import {
  computePayrollAmounts,
  normalizePayrollPaymentMode,
  normalizePayrollStatus,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-domain/manager-payroll-and-ledger.domain';
import {
  mapHrSummaryToRag,
  toLedgerEntriesWithBalance,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-mappers/manager-payroll-and-ledger.mapper';
import {
  PAYROLL_LEDGER_MOCK_SCENARIOS,
  PAYROLL_LEDGER_SCENARIO_NAMES,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-tests/fixtures/manager-payroll-and-ledger-mock-scenarios';
import {
  SEED_LEDGER_ROWS,
  SEED_SUMMARY,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-tests/harness/payroll-and-ledger.seed';

describe('PayrollAndLedger contract & domain', () => {
  it('enforces @Roles(MANAGER), @Idempotent() on all 6 mutations, and 8 harness states', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerPayrollAndLedgerQueryController)).toEqual([UserRole.MANAGER]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerPayrollAndLedgerCommandController)).toEqual([UserRole.MANAGER]);
    const proto = ManagerPayrollAndLedgerCommandController.prototype;
    for (const fn of [proto.generatePayrolls, proto.createPayroll, proto.updatePayroll, proto.updatePayrollStatus, proto.giveAdvance, proto.payDue]) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, fn)).toBe(true);
    }
    expect(MANAGER_PAYROLL_LEDGER_EVENTS.ADVANCE_GIVEN).toBe('STAFF_LEDGER.ADVANCE.GIVEN');
    expect(Object.keys(PAYROLL_LEDGER_MOCK_SCENARIOS)).toEqual([...PAYROLL_LEDGER_SCENARIO_NAMES]);
  });

  it('enforces pending = total - paid minor-unit invariants and mode/status normalization', () => {
    expect(computePayrollAmounts(2500000, 1000000)).toEqual({ totalMinor: 2500000, paidMinor: 1000000, pendingMinor: 1500000, status: 'PARTIAL' });
    expect(computePayrollAmounts(2500000, 2600000)).toBeNull();
    expect(normalizePayrollPaymentMode('NetBanking')).toBe('BANK_TRANSFER');
    expect(normalizePayrollPaymentMode('BARTER')).toBeNull();
    expect(normalizePayrollStatus('paid')).toBe('PAID');
    expect(normalizePayrollStatus('UNKNOWN')).toBeNull();
  });

  it('computes exact running ledger balance and RAG summary Markdown', () => {
    const entries = toLedgerEntriesWithBalance(SEED_LEDGER_ROWS);
    expect(entries.map((e) => e.balance)).toEqual([2500000, 2000000, 1000000]);
    expect(entries.map((e) => e.type)).toEqual(['Salary Generated', 'Advance Given', 'Due Paid']);
    expect(mapHrSummaryToRag(SEED_SUMMARY)).toContain('Salary Total: 2500000');
  });
});
