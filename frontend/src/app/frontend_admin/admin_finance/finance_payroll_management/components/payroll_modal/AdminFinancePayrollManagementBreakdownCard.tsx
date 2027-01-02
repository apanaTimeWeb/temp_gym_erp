// RESPONSIBILITY: Renders server-computed payroll breakdown (base, approved leaves, open advances, PT commission, net payable) (Rules 36, 109).
'use client';

import { useLocale, useTranslations } from 'next-intl';

import type { PayrollCalculationBreakdown } from '@/app/frontend_admin/admin_finance/finance_payroll_management/api/admin_finance_payroll_management_api';
import { AdminFinancePayrollManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementFormatCurrency';

interface AdminFinancePayrollManagementBreakdownCardProps {
  readonly breakdown: PayrollCalculationBreakdown | null;
  readonly loading: boolean;
  readonly error: boolean;
  readonly applyDeductions: boolean;
  readonly onToggleApply: (next: boolean) => void;
  readonly ptCommissionPct: string;
  readonly onChangePtCommissionPct: (val: string) => void;
}

/** Shows live itemized payroll adjustments sourced from PostgreSQL leave, advance, and PT tables. */
export default function AdminFinancePayrollManagementBreakdownCard({
  breakdown,
  loading,
  error,
  applyDeductions,
  onToggleApply,
  ptCommissionPct,
  onChangePtCommissionPct,
}: AdminFinancePayrollManagementBreakdownCardProps) {
  const locale = useLocale();
  const t = useTranslations('hr.admin_hr_payroll_modal');

  const fmt = (minor: number, currency: string) =>
    AdminFinancePayrollManagementFormatCurrency(minor, currency || 'INR', locale);

  return (
    <div className="rounded-xl border border-border bg-input p-4 space-y-3" data-testid="admin_hr-payroll-breakdown-card">
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
          <input
            type="checkbox"
            checked={applyDeductions}
            onChange={(e) => onToggleApply(e.target.checked)}
            data-testid="admin_hr-payroll-apply-deductions"
            className="h-4 w-4 accent-primary rounded border-border-input cursor-pointer"
          />
          {t('applyAdjustments')}
        </label>
        <div className="flex items-center gap-2">
          <label htmlFor="admin-hr-pt-commission-pct" className="text-xs text-text-secondary whitespace-nowrap">
            {t('ptCommissionPct')}
          </label>
          <input
            id="admin-hr-pt-commission-pct"
            data-testid="admin_hr-payroll-pt-pct"
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={ptCommissionPct}
            onChange={(e) => onChangePtCommissionPct(e.target.value)}
            className="w-20 min-h-9 rounded-lg border border-border-input bg-card px-2 py-1 text-xs text-text-primary tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
      </div>

      {loading && (
        <div role="status" aria-busy="true" className="h-16 rounded-lg bg-card motion-safe:animate-pulse" />
      )}
      {!loading && error && (
        <p role="alert" className="text-xs text-danger-text">{t('breakdownError')}</p>
      )}
      {!loading && !error && breakdown && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs border-t border-border pt-3">
          <dt className="text-text-secondary">{t('breakdownBase')}</dt>
          <dd className="text-end font-semibold text-text-primary tabular-nums">{fmt(breakdown.baseSalaryMinor, breakdown.currency)}</dd>

          <dt className="text-text-secondary">{t('breakdownLeaves', { days: breakdown.approvedLeaveDays })}</dt>
          <dd className="text-end font-semibold text-danger-text tabular-nums">-{fmt(breakdown.leaveDeductionMinor, breakdown.currency)}</dd>

          <dt className="text-text-secondary">{t('breakdownAdvances', { count: breakdown.openAdvanceIds.length })}</dt>
          <dd className="text-end font-semibold text-danger-text tabular-nums">-{fmt(breakdown.advanceDeductionMinor, breakdown.currency)}</dd>

          <dt className="text-text-secondary">{t('breakdownPt', { sessions: breakdown.completedPtSessions })}</dt>
          <dd className="text-end font-semibold text-success-text tabular-nums">+{fmt(breakdown.ptCommissionMinor, breakdown.currency)}</dd>

          <dt className="border-t border-border pt-1.5 font-bold text-text-primary">{t('breakdownNet')}</dt>
          <dd data-testid="admin_hr-payroll-breakdown-net" className="border-t border-border pt-1.5 text-end font-extrabold text-primary-text tabular-nums">
            {fmt(breakdown.netPayableMinor, breakdown.currency)}
          </dd>
        </dl>
      )}
    </div>
  );
}
