"use client";
// RESPONSIBILITY: Renders one formatted monetary cell in the payouts P&L statement.
// DATA FLOW: feature data props → AdminFinancePayoutsManagementPnLStatementCell → currency-formatted table cell

import { useLocale } from 'next-intl';
import { PAYOUTS_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementConstants';
import type { AdminPayoutsPnLStatementCellProps } from '@/app/frontend_admin/admin_finance/finance_payouts_management/types/AdminFinancePayoutsManagementPnLStatementCellPropsTypes';
import { AdminPayoutsFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payouts_management/utils/AdminFinancePayoutsManagementFormatCurrency';

export default function AdminFinancePayoutsManagementPnLStatementCell({ value, tone = 'text-text-primary' }: AdminPayoutsPnLStatementCellProps) {
  const locale = useLocale();
  const formatted = typeof value === 'number' && Number.isFinite(value)
    ? AdminPayoutsFormatCurrency(value, PAYOUTS_DEFAULT_CURRENCY_CODE, locale)
    : '—';
  return (
    <td className={`px-4 py-3 text-sm text-end tabular-nums whitespace-nowrap ${tone}`}>
      <span>{formatted}</span>
    </td>
  );
}
