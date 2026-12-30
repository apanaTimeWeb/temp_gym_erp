"use client";
// RESPONSIBILITY: Renders the top KPI stat cards (total staff, active staff, payroll metrics) for the HR module.
// DATA FLOW: feature data/state and user input → AdminFinanceSalaryAdvanceManagementKPIs → accessible UI/events routed to owning hooks (admin_finance/finance_salary_advance_management/components/kpis/AdminFinanceSalaryAdvanceManagementKPIs.tsx)

import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { AdminFinanceSalaryAdvanceManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/utils/AdminFinanceSalaryAdvanceManagementFormatCurrency';
import { ADMIN_FINANCE_SALARY_ADVANCE_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/constants/AdminFinanceSalaryAdvanceManagementConstants';

import { useAdminFinanceSalaryAdvanceManagementViewModel } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/hooks/useAdminFinanceSalaryAdvanceManagementViewModel';
import { IndianRupee, UserCheck, FileText, RefreshCw } from 'lucide-react';

/**
 * AdminFinanceSalaryAdvanceManagementKPIs renders the Finance SalaryAdvanceManagement kpis UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinanceSalaryAdvanceManagementKPIs: Renders the top KPI stat cards (total staff, active staff, payroll metrics) for the HR module.
 * @dependencies Consumes AdminFinanceSalaryAdvanceManagementFormatCurrency, useAdminFinanceSalaryAdvanceManagementViewModel.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinanceSalaryAdvanceManagementKPIs() {
  const t = useTranslations();
  const locale = useLocale();
  const { summary, summaryStatus, retrySummary } = useAdminFinanceSalaryAdvanceManagementViewModel();


  if (summaryStatus === 'pending') {
    return <div role="status" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-busy="true" aria-label={t('hr.AdminAuditRepair.summaryLoading')} data-testid="admin_hr-adminhrkpis-loading">{['summary-kpi-1', 'summary-kpi-2', 'summary-kpi-3', 'summary-kpi-4'].map((key) => <div key={key} className="h-28 rounded-xl border border-border bg-card motion-safe:animate-pulse" />)}</div>;
  }
  if (summaryStatus === 'error' || !summary) {
    return <div className="rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text" role="alert" data-testid="admin_hr-adminhrkpis-error">
      <p>{t('hr.AdminAuditRepair.summaryFailed')}</p>
      <button type="button" onClick={() => void retrySummary()} className="mt-2 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-border bg-card px-3 font-semibold text-text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="hr-management-hr-management-kp-is-retry-summary"><RefreshCw size={16} strokeWidth={2} aria-hidden="true" />{t('hr.AdminAuditRepair.retrySummary')}</button>
    </div>;
  }

  const kpis = [
    { label: t('hr.AdminAuditRepair.totalSalaryGenerated'), value: AdminFinanceSalaryAdvanceManagementFormatCurrency(summary.totalSalaryThisMonth, ADMIN_FINANCE_SALARY_ADVANCE_DEFAULT_CURRENCY_CODE, locale), icon: IndianRupee, colorClass: 'text-primary', bgClass: 'bg-primary-subtle', topBar: 'from-primary via-warning to-transparent' },
    { label: t('hr.AdminAuditRepair.totalPaid'), value: AdminFinanceSalaryAdvanceManagementFormatCurrency(summary.totalSalaryPaid, ADMIN_FINANCE_SALARY_ADVANCE_DEFAULT_CURRENCY_CODE, locale), icon: UserCheck, colorClass: 'text-success-text', bgClass: 'bg-success-bg', topBar: 'from-success via-primary to-transparent' },
    { label: t('hr.AdminAuditRepair.outstandingDue'), value: AdminFinanceSalaryAdvanceManagementFormatCurrency(summary.totalSalaryDue, ADMIN_FINANCE_SALARY_ADVANCE_DEFAULT_CURRENCY_CODE, locale), icon: FileText, colorClass: 'text-warning-text', bgClass: 'bg-warning-bg', topBar: 'from-warning via-primary to-transparent' },
    { label: t('hr.AdminAuditRepair.advanceGiven'), value: AdminFinanceSalaryAdvanceManagementFormatCurrency(summary.totalAdvanceGiven, ADMIN_FINANCE_SALARY_ADVANCE_DEFAULT_CURRENCY_CODE, locale), icon: IndianRupee, colorClass: 'text-danger-text', bgClass: 'bg-danger-bg', topBar: 'from-danger via-warning to-transparent' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="admin_hr-adminhrkpis-summary">
      {kpis.map((k) => (
        <div key={k.label} className="relative overflow-hidden rounded-2xl p-5 shadow-card border border-border bg-card space-y-2">
          <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${k.topBar}`} />
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary leading-snug">{k.label}</p>
            <div className={`p-2 rounded-xl border border-border shrink-0 flex items-center justify-center ${k.bgClass}`}>
              <k.icon size={18} strokeWidth={2} aria-hidden="true" className={k.colorClass} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-text-primary tabular-nums leading-tight break-words">{k.value}</p>
        </div>
      ))}
    </div>
  );
}
