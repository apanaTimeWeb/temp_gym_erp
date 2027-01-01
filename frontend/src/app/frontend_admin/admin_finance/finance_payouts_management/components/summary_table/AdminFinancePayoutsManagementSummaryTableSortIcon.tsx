"use client";
// RESPONSIBILITY: Renders the sortable-direction icon for one payouts summary table header.
// DATA FLOW: feature sort state → AdminFinancePayoutsManagementSummaryTableSortIcon → accessible chevron icon

import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';
import type { AdminPayoutsSummaryTableSortIconProps } from '@/app/frontend_admin/admin_finance/finance_payouts_management/types/AdminFinancePayoutsManagementSummaryTableSortIconPropsTypes';

export default function AdminFinancePayoutsManagementSummaryTableSortIcon({ column, sortKey, sortDir }: AdminPayoutsSummaryTableSortIconProps) {
  if (column !== sortKey) return <ChevronsUpDown size={18} className="text-disabled" strokeWidth={2} aria-hidden="true" />;
  return sortDir === 'asc'
    ? <ChevronUp size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
    : <ChevronDown size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />;
}
