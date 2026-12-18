import type { ManagerFinancePaymentsAndSummaryDateRange } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary.types';
// RESPONSIBILITY: Owns finance date-range presets used by the finance toolbar.
/**
 * @description Provides the ManagerFinancePaymentsAndSummaryDateFilterConstants implementation for the finance module.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export const MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_DATE_RANGE_OPTIONS = [
  { value: 'this_month', label: 'This Month', labelKey: 'COPY_MONTH' },
  { value: 'last_month', label: 'Last Month', labelKey: 'COPY_LAST_MONTH' },
  { value: 'last_3_months', label: 'Last 3 Months', labelKey: 'COPY_LAST_3_MONTHS' },
  { value: 'last_6_months', label: 'Last 6 Months', labelKey: 'COPY_LAST_6_MONTHS' },
  { value: 'this_year', label: 'This Year', labelKey: 'COPY_THIS_YEAR' },
  { value: 'monthly', label: 'Monthly (All Time)', labelKey: 'COPY_MONTHLY_ALL_TIME' },
  { value: 'yearly', label: 'Yearly (All Time)', labelKey: 'COPY_YEARLY_ALL_TIME' },
  { value: 'custom', label: 'Custom Range', labelKey: 'COPY_CUSTOM_RANGE' },
] as const satisfies readonly { value: ManagerFinancePaymentsAndSummaryDateRange; label: string; labelKey: string }[];
