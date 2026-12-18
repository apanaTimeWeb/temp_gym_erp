"use client";
// RESPONSIBILITY: Renders the sortable-direction icon for one payouts P&L table header.
// DATA FLOW: feature sort state → AdminFinancePayoutsManagementPnLStatementSortIcon → accessible chevron icon

import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';
import type { AdminPayoutsPnLStatementSortIconProps } from '@/app/frontend_admin/admin_finance/finance_payouts_management/types/AdminFinancePayoutsManagementPnLStatementSortIconPropsTypes';

export default function AdminFinancePayoutsManagementPnLStatementSortIcon({ column, sortKey, sortDir }: AdminPayoutsPnLStatementSortIconProps) {
  if (column !== sortKey) return <ChevronsUpDown size={18} className="text-disabled" strokeWidth={2} aria-hidden="true" />;
  return sortDir === 'asc'
    ? <ChevronUp size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
    : <ChevronDown size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />;
}
