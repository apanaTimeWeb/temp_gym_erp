"use client";
// RESPONSIBILITY: Renders the visual sort-direction indicator for the Admin Finance payroll table.
// DATA FLOW: feature sort state → AdminFinancePayrollManagementPayrollSortIndicator → accessible chevron icon

import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';
import type { AdminFinancePayrollManagementPayrollSortIndicatorProps } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementPayrollSortIndicatorPropsTypes';

export default function AdminFinancePayrollManagementPayrollSortIndicator({
  active,
  direction,
}: AdminFinancePayrollManagementPayrollSortIndicatorProps) {
  if (!active) return <ChevronsUpDown aria-hidden="true" className="text-disabled shrink-0" size={18} strokeWidth={2} />;
  return direction === 'asc'
    ? <ChevronUp aria-hidden="true" className="text-text-primary shrink-0" size={18} strokeWidth={2} />
    : <ChevronDown aria-hidden="true" className="text-text-primary shrink-0" size={18} strokeWidth={2} />;
}
