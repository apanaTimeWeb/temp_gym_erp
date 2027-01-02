"use client";
// RESPONSIBILITY: Owns search, branch-status filtering, analytics date-range controls, and Add Branch CTA for Admin Branches.
// DATA FLOW: feature data/state and user input → AdminGymsBranchesDirectoryToolbar → accessible UI/events routed to owning hooks.

import { useTranslations } from 'next-intl';
import { Calendar, Plus, Search, ShieldCheck } from 'lucide-react';
import { useAdminBranchesLogic } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryLogic';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/searchable_dropdown/AdminGymsBranchesDirectorySearchableDropdown';
import { BRANCH_STATUS_OPTIONS, BRANCH_TIME_RANGE_OPTIONS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';

/** Renders branch management toolbar with search, status/range selectors, and primary Add Branch action. */
export default function AdminGymsBranchesDirectoryToolbar() {
  const t = useTranslations();

  const {
    branches,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    timeRange,
    setTimeRange,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    openCreateModal,
  } = useAdminBranchesLogic();

  return (
    <div className="relative flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-subtle">
            <Calendar className="h-5 w-5 text-primary" aria-hidden="true" size={18} strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-base font-bold text-text-primary">
              {t('branches.admin_branches_toolbar.text_b6d6b08977')}
              {branches.length > 0 ? ` (${branches.length})` : ''}
            </h1>
            <span className="mt-0.5 flex items-center gap-1 text-xs text-secondary">
              <ShieldCheck size={18} className="text-success-text" aria-hidden="true" strokeWidth={2} />{' '}
              {t('branches.admin_branches_toolbar.text_377d867c5c')}
            </span>
          </div>
        </div>
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-64">
            <label htmlFor="admin_branches-search" className="sr-only">
              {t('branches.admin_branches_toolbar.text_ab2f8364dc')}
            </label>
            <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center">
              <Search size={18} aria-hidden="true" className="text-secondary" strokeWidth={2} />
            </span>
            <input
              id="admin_branches-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('branches.admin_branches_toolbar.text_a51f2fb3bd')}
              className="min-h-11 w-full rounded-lg border border-border bg-input ps-9 pe-3 text-sm text-text-primary placeholder:text-secondary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
              data-testid="admin_branches-admin_branches-toolbar-search"
            />
          </div>
          <div className="w-full sm:w-44">
            <AdminNavigationLayoutSearchableDropdown
              ariaLabel={t('branches.admin_branches_toolbar.text_1f1f8bfdd5')}
              options={BRANCH_STATUS_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
              value={statusFilter}
              onChange={(value) => setStatusFilter(value as typeof statusFilter)}
              placeholder={t('branches.admin_branches_toolbar.text_9cb29e734a')}
              testId="admin_branches-admin_branches-toolbar-control"
            />
          </div>
          <div className="w-full sm:w-44">
            <AdminNavigationLayoutSearchableDropdown
              ariaLabel={t('branches.admin_branches_toolbar.text_a1c4a4c55b')}
              options={BRANCH_TIME_RANGE_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
              value={timeRange}
              onChange={(value) => setTimeRange(value as typeof timeRange)}
              placeholder={t('branches.admin_branches_toolbar.text_119c12c518')}
              testId="admin_branches-admin_branches-toolbar-control-2"
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95"
            data-testid="admin_branches-toolbar-add-branch"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('branches.admin_branches_toolbar.add_branch')}</span>
          </button>
        </div>
      </div>

      {timeRange === 'custom' && (
        <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:flex-wrap sm:items-center">
          <label htmlFor="admin_branches-start-date" className="text-sm font-medium text-secondary">
            {t('branches.admin_branches_toolbar.text_c4d63e4c56')}
          </label>
          <input
            id="admin_branches-start-date"
            type="date"
            className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base sm:w-auto"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            data-testid="admin_branches-admin_branches-toolbar-control-3"
          />
          <label htmlFor="admin_branches-end-date" className="text-sm font-medium text-secondary">
            {t('branches.admin_branches_toolbar.text_7e7fbc8110')}
          </label>
          <input
            id="admin_branches-end-date"
            type="date"
            className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base sm:w-auto"
            value={endDate}
            min={startDate}
            onChange={(event) => setEndDate(event.target.value)}
            data-testid="admin_branches-admin_branches-toolbar-control-4"
          />
        </div>
      )}
    </div>
  );
}
