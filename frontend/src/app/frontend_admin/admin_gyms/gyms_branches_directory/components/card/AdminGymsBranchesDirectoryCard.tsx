"use client";
// RESPONSIBILITY: Renders filtered branch records as KPI cards with edit/status actions and detail-drawer triggers.
// DATA FLOW: useAdminBranchesLogic → AdminGymsBranchesDirectoryCard → detail drawer / edit modal / status modal.

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Building2, ChevronRight, Pencil, Power, TrendingDown, TrendingUp, Users, Activity } from 'lucide-react';
import { useAdminBranchesLogic } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryLogic';
import { AdminBranchesFormatCurrency } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryFormatCurrency';
import { ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';
import AdminBranchesCardSkeleton from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/card/AdminGymsBranchesDirectoryCardSkeleton';
import AdminBranchesEmptyState from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/empty_state/AdminGymsBranchesDirectoryEmptyState';
import { BRANCH_STATUS_LABEL_KEYS, BRANCH_STATUS_STYLES, DEFAULT_BRANCH_CURRENCY_CODE } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';

/** Displays branch summary cards with financial KPIs, navigation links, edit, and status actions. */
export default function AdminGymsBranchesDirectoryCard() {
  const locale = useLocale();
  const t = useTranslations();

  const { branches, isPending, isError, openDetail, openEditModal, openStatusModal, clearFilters, retry } = useAdminBranchesLogic();

  if (isPending) return <AdminBranchesCardSkeleton />;

  if (isError) {
    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg"><Building2 size={18} className="text-danger-text" aria-hidden="true" strokeWidth={2} /></div>
        <p className="text-sm font-medium text-text-primary">{t('branches.admin_branches_card.text_6a5638d4a1')}</p>
        <p className="text-xs text-secondary">{t('branches.admin_branches_card.text_36f1f2dde6')}</p>
        <button type="button" onClick={() => void retry()} className="min-h-11 min-w-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95" data-testid="admin_branches-admin_branches-card-control">{t('branches.admin_branches_card.text_9f5cd8a2e8')}</button>
      </div>
    );
  }

  if (!branches.length) return <AdminBranchesEmptyState onClearFilters={clearFilters} />;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {branches.map((branch, idx) => (
        <div key={branch.id} className="rounded-xl border border-border bg-card p-5 shadow-card motion-safe:transition-shadow motion-safe:duration-base hover:shadow-card">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary"><Building2 size={18} aria-hidden="true" strokeWidth={2} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold leading-tight text-text-primary">{branch.name}</h2>
                {branch.isPrimary && (
                  <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-primary-text">
                    {t('branches.admin_branches_card.primary_badge')}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-secondary">{branch.location}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => openDetail(branch, 'revenue')} className="group min-h-11 min-w-11 rounded-xl border border-transparent bg-input p-3 text-start hover:border-border hover:bg-success-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95" data-testid={`admin_branches-admin_branches-card-control-2-map42-${idx}-1`}>
              <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-secondary"><TrendingUp size={18} className="text-success-text" aria-hidden="true" strokeWidth={2} /> {t('branches.admin_branches_card.text_35cf82f9d2')}</span>
              <div className="font-bold tabular-nums text-text-primary motion-safe:transition-colors motion-safe:duration-base group-hover:text-success-text">{AdminBranchesFormatCurrency(branch.revenue, branch.currency ?? DEFAULT_BRANCH_CURRENCY_CODE, locale)}</div>
              <span className="mt-1 flex items-center gap-0.5 text-xs text-success-text"><span>{t('branches.admin_branches_card.text_badd385121')}</span><ChevronRight size={18} aria-hidden="true" strokeWidth={2} /></span>
            </button>
            <button type="button" onClick={() => openDetail(branch, 'expenses')} className="group min-h-11 min-w-11 rounded-xl border border-transparent bg-input p-3 text-start hover:border-border hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95" data-testid={`admin_branches-admin_branches-card-control-3-map42-${idx}-2`}>
              <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-secondary"><TrendingDown size={18} className="text-danger-text" aria-hidden="true" strokeWidth={2} /> {t('branches.admin_branches_card.text_8d437dbf95')}</span>
              <div className="font-bold tabular-nums text-text-primary motion-safe:transition-colors motion-safe:duration-base group-hover:text-danger-text">{AdminBranchesFormatCurrency(branch.expenses, branch.currency ?? DEFAULT_BRANCH_CURRENCY_CODE, locale)}</div>
              <span className="mt-1 flex items-center gap-0.5 text-xs text-danger-text"><span>{t('branches.admin_branches_card.text_badd385121')}</span><ChevronRight size={18} aria-hidden="true" strokeWidth={2} /></span>
            </button>
            <button type="button" onClick={() => openDetail(branch, 'students')} className="group min-h-11 min-w-11 rounded-xl border border-transparent bg-input p-3 text-start hover:border-border hover:bg-warning-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95" data-testid={`admin_branches-admin_branches-card-control-4-map42-${idx}-3`}>
              <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-secondary"><Users size={18} className="text-warning-text" aria-hidden="true" strokeWidth={2} /> {t('branches.admin_branches_card.text_fcfac3efb6')}</span>
              <div className="font-bold tabular-nums text-text-primary motion-safe:transition-colors motion-safe:duration-base group-hover:text-warning-text">{branch.studentsCount}</div>
              <span className="mt-1 flex items-center gap-0.5 text-xs text-warning-text"><span>{t('branches.admin_branches_card.text_badd385121')}</span><ChevronRight size={18} aria-hidden="true" strokeWidth={2} /></span>
            </button>
            <button type="button" onClick={() => openDetail(branch, 'staff')} className="group min-h-11 min-w-11 rounded-xl border border-transparent bg-input p-3 text-start hover:border-border hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95" data-testid={`admin_branches-admin_branches-card-control-5-map42-${idx}-4`}>
              <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-secondary"><Activity size={18} className="text-text-primary" aria-hidden="true" strokeWidth={2} /> {t('branches.admin_branches_card.text_a4730a22cf')}</span>
              <div className="font-bold tabular-nums text-text-primary">{branch.staffCount}</div>
              <span className="mt-1 flex items-center gap-0.5 text-xs text-text-primary"><span>{t('branches.admin_branches_card.text_badd385121')}</span><ChevronRight size={18} aria-hidden="true" strokeWidth={2} /></span>
            </button>
          </div>

          <div className="mt-5 space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={`rounded-full px-2 py-1 text-xs font-bold uppercase tracking-wider ${BRANCH_STATUS_STYLES[branch.status]}`} data-testid="branches-directory-branches-directory-card-status-badge">{t(BRANCH_STATUS_LABEL_KEYS[branch.status])}</span>
              <span className="break-all text-xs font-medium text-secondary">{t('branches.admin_branches_card.text_d789a1e992')} {branch.branchCode || branch.id.slice(0, 8).toUpperCase()}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(branch.id)}
                  title={t('branches.admin_branches_card.edit_title')}
                  data-testid={`admin_branches-card-edit-${branch.id}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-input px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
                >
                  <Pencil size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t('branches.admin_branches_card.edit_label')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openStatusModal(branch.id)}
                  title={t(branch.status === 'active' ? 'branches.admin_branches_card.deactivate_title' : 'branches.admin_branches_card.reactivate_title')}
                  data-testid={`admin_branches-card-status-toggle-${branch.id}`}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base ${
                    branch.status === 'active' ? 'bg-danger-bg text-danger-text hover:opacity-90' : 'bg-success-bg text-success-text hover:opacity-90'
                  }`}
                >
                  <Power size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t(branch.status === 'active' ? 'branches.admin_branches_card.deactivate_label' : 'branches.admin_branches_card.reactivate_label')}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`${ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES.healthAlerts}?search=${encodeURIComponent(branch.name)}`}
                  data-testid={`admin_gyms_branches_directory-card-health-alerts-${branch.id}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-border bg-input px-3 py-2 text-xs font-semibold text-secondary hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
                  title={t('branches.admin_branches_card.health_alerts_title')}
                >
                  {t('branches.admin_branches_card.health_alerts_label')}
                </Link>
                <Link
                  href={ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES.comparison}
                  data-testid={`admin_gyms_branches_directory-card-compare-${branch.id}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-border bg-input px-3 py-2 text-xs font-semibold text-secondary hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
                  title={t('branches.admin_branches_card.compare_title')}
                >
                  {t('branches.admin_branches_card.compare_label')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
