// RESPONSIBILITY: Maps recovery-center DB queries into strict FE SuperadminBillingInvoicesV1DataSchema (Rules 70, 109, 122).
// FLOW: QueryService -> mapRecoveryCenterToWire -> GET /invoices/recovery-center response.

import { SUPERADMIN_INVOICES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';
import {
  parseRecoveryPolicyJson,
  toSafeInteger,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-domain/superadmin-billing-invoices-management.domain';

import type {
  InvoiceRecoveryCenterWirePayload,
  RawReconciliationInvoiceRow,
  RawRecoveryInvoiceRow,
  RawRecoveryPolicySettingRow,
  RawRecoverySummaryRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Projects currency-safe recovery-center summary, overdue rows, voided reconciliation, and policy. */
export function mapRecoveryCenterToWire(input: {
  summary: RawRecoverySummaryRow | undefined;
  recoveryRows: readonly RawRecoveryInvoiceRow[];
  reconciliationRows: readonly RawReconciliationInvoiceRow[];
  policyRow: RawRecoveryPolicySettingRow | undefined;
}): InvoiceRecoveryCenterWirePayload {
  const currency =
    input.summary?.dominant_currency?.trim().toUpperCase() ||
    SUPERADMIN_INVOICES_LIMITS.DEFAULT_CURRENCY;

  return {
    summary: {
      failed: toSafeInteger(input.summary?.failed_count ?? 0, 'recovery.failed_count'),
      inRecovery: toSafeInteger(
        input.summary?.in_recovery_count ?? 0,
        'recovery.in_recovery_count',
      ),
      recoveredIncome: toSafeInteger(
        input.summary?.recovered_income_minor ?? 0,
        'recovery.recovered_income_minor',
      ),
      unrecoveredIncome: toSafeInteger(
        input.summary?.unrecovered_income_minor ?? 0,
        'recovery.unrecovered_income_minor',
      ),
      currency,
    },
    recovery: input.recoveryRows.map((row) => ({
      gym: row.gym_name?.trim() || 'Unknown gym',
      invoice: row.invoice_number,
      amount: toSafeInteger(row.total_minor, 'recovery.total_minor'),
      currency: row.currency.toUpperCase(),
      attempts: toSafeInteger(row.recovery_attempts, 'recovery.attempts'),
      nextRetry: row.next_retry_at ? toIsoString(row.next_retry_at) : '',
      daysLate: Math.max(0, toSafeInteger(row.days_late, 'recovery.days_late')),
      reason: row.failure_reason?.trim() || 'Not specified',
    })),
    reconciliation: input.reconciliationRows.map((row) => ({
      type: 'Voided invoice',
      gym: row.gym_name?.trim() || 'Unknown gym',
      amount: toSafeInteger(row.total_minor, 'reconciliation.total_minor'),
      currency: row.currency.toUpperCase(),
      status: row.status,
    })),
    policy: parseRecoveryPolicyJson(input.policyRow?.setting_value_json),
  };
}
