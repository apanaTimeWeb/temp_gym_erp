// RESPONSIBILITY: Extracts safe plain-text error messages for domain failures only inside payroll_and_ledger.
import { isManagerPayrollAndLedgerDomainError } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerPayrollAndLedgerDomainError';

/**
 * @description Returns the domain error message when verified as ManagerPayrollAndLedgerDomainError; falls back to i18n copy for runtime/network errors.
 */
export function getManagerPayrollAndLedgerErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isManagerPayrollAndLedgerDomainError(error) && error.message.trim().length > 0) {
    return error.message;
  }
  return fallbackMessage;
}
