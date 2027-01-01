"use client";
// RESPONSIBILITY: Renders the top KPI stat cards for the Finance Payroll module.
// DATA FLOW: feature data/state → AdminFinancePayrollManagementKPIs → semantic-token KPI cards & route links

import Link from 'next/link';
import { FileText, IndianRupee, RefreshCw, UserCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { ADMIN_FINANCE_PAYROLL_ROUTES } from '@/app/frontend_admin/admin_finance/finance_payroll_management/config/admin_finance_payroll_management.url_config';
import { ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants';
import { useAdminFinancePayrollManagementViewModel } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementViewModel';
import { AdminFinancePayrollManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementFormatCurrency';

export default function AdminFinancePayrollManagementKPIs() {
  const t = useTranslations();
  const locale = useLocale();
  const { summary, summaryStatus, retrySummary } = useAdminFinancePayrollManagementViewModel();

  if (summaryStatus === 'pending') {
    return (
      <div
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        aria-busy="true"
        aria-label={t('hr.AdminAuditRepair.summaryLoading')}
        data-testid="admin_hr-adminhrkpis-loading"
      >
        {['summary-kpi-1', 'summary-kpi-2', 'summary-kpi-3', 'summary-kpi-4'].map((key) => (
          <div key={key} className="h-28 rounded-xl border border-border bg-card motion-safe:animate-pulse motion-safe:duration-base" />
        ))}
      </div>
    );
  }

  if (summaryStatus === 'error' || !summary) {
    return (
      <div className="rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text" role="alert" data-testid="admin_hr-adminhrkpis-error">
        <p>{t('hr.AdminAuditRepair.summaryFailed')}</p>
        <button
          type="button"
          onClick={() => void retrySummary()}
          className="mt-2 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg px-3 font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="hr-management-hr-management-kp-is-retry-summary"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          {t('hr.AdminAuditRepair.retrySummary')}
        </button>
      </div>
    );
  }

  const kpis = [
    {
      label: t('hr.AdminAuditRepair.totalSalaryGenerated'),
      value: AdminFinancePayrollManagementFormatCurrency(summary.totalSalaryThisMonth, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale),
      icon: IndianRupee,
      colorClass: 'text-primary-text',
      bgClass: 'bg-primary-subtle',
      borderClass: 'border-border',
      topBarClass: 'bg-primary',
    },
    {
      label: t('hr.AdminAuditRepair.totalPaid'),
      value: AdminFinancePayrollManagementFormatCurrency(summary.totalSalaryPaid, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale),
      icon: UserCheck,
      colorClass: 'text-success-text',
      bgClass: 'bg-success-bg',
      borderClass: 'border-border hover:border-success',
      topBarClass: 'bg-success',
      href: ADMIN_FINANCE_PAYROLL_ROUTES.staffLedger,
    },
    {
      label: t('hr.AdminAuditRepair.outstandingDue'),
      value: AdminFinancePayrollManagementFormatCurrency(summary.totalSalaryDue, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale),
      icon: FileText,
      colorClass: 'text-warning-text',
      bgClass: 'bg-warning-bg',
      borderClass: 'border-border hover:border-warning',
      topBarClass: 'bg-warning',
      href: ADMIN_FINANCE_PAYROLL_ROUTES.staffDues,
    },
    {
      label: t('hr.AdminAuditRepair.advanceGiven'),
      value: AdminFinancePayrollManagementFormatCurrency(summary.totalAdvanceGiven, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale),
      icon: IndianRupee,
      colorClass: 'text-danger-text',
      bgClass: 'bg-danger-bg',
      borderClass: 'border-border hover:border-danger',
      topBarClass: 'bg-danger',
      href: ADMIN_FINANCE_PAYROLL_ROUTES.salaryAdvance,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="admin_hr-adminhrkpis-summary">
      {kpis.map((k) => {
        const cardClass = `relative overflow-hidden rounded-2xl p-5 bg-card shadow-card border ${k.borderClass} space-y-2`;
        const content = (
          <>
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${k.topBarClass}`} />
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary leading-snug">{k.label}</p>
              <div className={`p-2 rounded-xl border border-border shrink-0 flex items-center justify-center ${k.bgClass}`}>
                <k.icon size={18} strokeWidth={2} className={k.colorClass} aria-hidden="true" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-text-primary tabular-nums leading-tight break-words">{k.value}</p>
          </>
        );
        if (!k.href) {
          return (
            <div key={k.label} className={cardClass}>
              {content}
            </div>
          );
        }
        return (
          <Link
            key={k.label}
            href={k.href}
            className={`${cardClass} motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );
}
