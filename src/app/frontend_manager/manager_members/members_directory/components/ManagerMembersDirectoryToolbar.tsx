// RESPONSIBILITY: Renders ManagerMembersDirectoryToolbar's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useQueryClient } from '@tanstack/react-query';

import { Search, RefreshCw, Plus, Download, Calendar, ShieldAlert, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { MEMBER_EXPORT_FORMATS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_shared.constants';
import { MEMBER_STATUS_OPTIONS, MEMBER_GENDER_OPTIONS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_ui.constants';
import { useManagerMembersDirectoryLogic } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryLogic';
import { useFetchPlans } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryQueries';
import { ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';

/** @description Renders the ManagerMembersDirectoryToolbar component for its owning Manager frontend boundary. */
export default function ManagerMembersDirectoryToolbar() {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };

  const {
    search, setSearch,
    statusFilter, setStatusFilter,
    genderFilter, setGenderFilter,
    planFilter, setPlanFilter,
    expiryFrom, expiryTo, setExpiryRange,
    hasActiveFilters, clearFilters,
    openAdd, exportMembers,
  } = useManagerMembersDirectoryLogic();
  const hasInvalidDateRange = Boolean(expiryFrom && expiryTo && expiryFrom > expiryTo);
  const { data: plansData } = useFetchPlans();
  const plans = plansData || [];

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
  };

  const handleExpiryPreset = (preset: string) => {
    const now = new Date();
    const formatYMD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (preset === 'all') {
      setExpiryRange('', '');
    } else if (preset === 'this_week') {
      const dayOfWeek = now.getDay();
      const diffToMonday = (dayOfWeek + 6) % 7;
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - diffToMonday);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      setExpiryRange(formatYMD(startOfWeek), formatYMD(endOfWeek));
    } else if (preset === 'this_month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setExpiryRange(formatYMD(startOfMonth), formatYMD(endOfMonth));
    } else if (preset === 'next_month') {
      const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const endOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 2, 0);
      setExpiryRange(formatYMD(startOfNextMonth), formatYMD(endOfNextMonth));
    } else if (preset === 'expired') {
      setExpiryRange('2020-01-01', formatYMD(now));
    }
  };

  const currentExpiryPreset = (() => {
    if (!expiryFrom && !expiryTo) return 'all';
    const now = new Date();
    const formatYMD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (expiryTo === formatYMD(now) && expiryFrom === '2020-01-01') return 'expired';
    const startOfMonth = formatYMD(new Date(now.getFullYear(), now.getMonth(), 1));
    const endOfMonth = formatYMD(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    if (expiryFrom === startOfMonth && expiryTo === endOfMonth) return 'this_month';
    const startOfNextMonth = formatYMD(new Date(now.getFullYear(), now.getMonth() + 1, 1));
    const endOfNextMonth = formatYMD(new Date(now.getFullYear(), now.getMonth() + 2, 0));
    if (expiryFrom === startOfNextMonth && expiryTo === endOfNextMonth) return 'next_month';
    return 'custom';
  })();

  // Build plan options dynamically from live plan list (Rule 3B — no hardcoded plans)
  const planOptions = [
    { label: t("COPY_ALL_PLANS"), value: 'All' },
    ...plans.map(p => ({ label: p.name, value: p.id })),
  ];

  return (
    <div className="relative z-10 bg-card rounded-2xl shadow-card border border-border p-4 flex flex-col gap-3">
      {/* Row 1: Search + Primary Actions */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative w-full lg:w-72">
          <Search size={18} strokeWidth={2} aria-hidden="true" className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 ps-10 pe-3 py-2 border border-border-input hover:border-primary rounded-xl text-sm w-full bg-input text-text-primary placeholder:text-text-secondary" data-testid="manager_members-members-toolbar-input-value"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t("COPY_SEARCH_NAME_PHONE")}
            aria-label={t("COPY_SEARCH_NAME_PHONE")} />
        </div>
        <div className="flex flex-wrap gap-2 w-full lg:w-auto items-center justify-start lg:justify-end">
          <button data-testid="manager_members-members-toolbar-refresh"
            onClick={handleRefresh}
            className="min-h-11 flex justify-center items-center gap-2 px-3.5 py-2 text-sm border border-border-input bg-input hover:bg-surface-hover rounded-xl text-text-primary font-semibold w-full sm:w-auto motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
            type="button">
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_REFRESH")}</button>
          {MEMBER_EXPORT_FORMATS.map((fmt, mapIndex) => (
            <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 flex justify-center items-center gap-2 px-3.5 py-2 text-sm border border-border-input bg-input hover:bg-surface-hover rounded-xl text-text-primary font-semibold motion-safe:transition-colors motion-safe:transition-transform w-full sm:w-auto motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid={`manager_members-members-managermemberstoolbar-button-exportmembers-${mapIndex}`}
              key={fmt.value}
              onClick={() => void exportMembers(fmt.value)}
              aria-label={fmt.label}
              type="button">
              <Download size={18} strokeWidth={2} aria-hidden="true" /> {fmt.label}
            </button>
          ))}
          <button data-testid="manager_members-members-toolbar-add"
            onClick={openAdd}
            className="min-h-11 flex justify-center items-center gap-2 px-4 py-2 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-hover rounded-xl motion-safe:transition-colors motion-safe:transition-transform shadow-card w-full sm:w-auto motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
            type="button">
            <Plus size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_ADD_MEMBER")}</button>
        </div>
      </div>

      {/* Row 2: Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <ManagerSearchableDropdown dataTestId="manager_members-managermemberstoolbar-managersearchabledropdown-1"
          value={statusFilter}
          onChange={(val) => setStatusFilter(String(val))}
          className="w-full sm:w-44"
          options={MEMBER_STATUS_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
          placeholder={t("COPY_FILTER_STATUS")}
          data-testid="manager_members-managermemberstoolbar-searchable-dropdown-1"/>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'SUSPENDED' ? 'All' : 'SUSPENDED')}
          data-testid="manager_members-toolbar-blacklist-toggle"
          className={`min-h-11 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
            statusFilter === 'SUSPENDED' || statusFilter === 'BANNED'
              ? 'bg-danger text-on-danger border-danger shadow-card'
              : 'bg-danger-bg text-danger-text border-danger'
          }`}
          aria-label={t('COPY_FILTER_BLACKLISTED')}
        >
          <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_BLACKLISTED')}</span>
        </button>
        <ManagerSearchableDropdown dataTestId="manager_members-managermemberstoolbar-managersearchabledropdown-2"
          value={genderFilter}
          onChange={(val) => setGenderFilter(String(val))}
          className="w-full sm:w-40"
          options={MEMBER_GENDER_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
          placeholder={t("COPY_FILTER_GENDER")}
          data-testid="manager_members-managermemberstoolbar-searchable-dropdown-2"/>
        <ManagerSearchableDropdown dataTestId="manager_members-managermemberstoolbar-managersearchabledropdown-3"
          value={planFilter}
          onChange={(val) => setPlanFilter(String(val))}
          className="w-full sm:w-44"
          options={planOptions}
          placeholder={t("COPY_FILTER_PLAN")}
          data-testid="manager_members-managermemberstoolbar-searchable-dropdown-3"/>
        <div className="w-full sm:w-44">
          <ManagerSearchableDropdown
            dataTestId="manager_members-managermemberstoolbar-expiry-preset"
            value={currentExpiryPreset}
            onChange={(val) => handleExpiryPreset(String(val))}
            options={[
              { label: t('COPY_EXPIRY_ALL'), value: 'all' },
              { label: t('COPY_EXPIRY_THIS_WEEK'), value: 'this_week' },
              { label: t('COPY_EXPIRY_THIS_MONTH'), value: 'this_month' },
              { label: t('COPY_EXPIRY_NEXT_MONTH'), value: 'next_month' },
              { label: t('COPY_EXPIRY_PAST_DUE'), value: 'expired' },
              { label: t('COPY_EXPIRY_CUSTOM'), value: 'custom' },
            ]}
            placeholder={t('COPY_EXPIRY_FILTER_PLACEHOLDER')}
            ariaLabel={t('COPY_EXPIRY_PRESET_FILTER')}
          />
        </div>
        <div className="flex flex-col gap-1 w-full sm:w-auto">
          <div className={`flex flex-wrap sm:flex-nowrap items-center gap-1.5 border rounded-xl px-3 py-1.5 bg-input text-sm w-full sm:w-auto min-h-11 ${hasInvalidDateRange ? 'border-danger' : 'border-border-input'}`}>
            <Calendar size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" data-testid="manager_members-managermemberstoolbar-interactive"/>
            <input className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page bg-transparent text-text-secondary text-xs min-h-9" data-testid="manager_members-members-toolbar-input-date-1"
              type="date"
              value={expiryFrom}
              max={expiryTo || undefined}
              aria-invalid={hasInvalidDateRange}
              aria-describedby={hasInvalidDateRange ? 'manager-members-date-range-error' : undefined}
              onChange={e => setExpiryRange(e.target.value, expiryTo)}
              title={t("COPY_EXPIRY_3")}
              aria-label={t("COPY_EXPIRY_DATE_3")}
            />
            <span className="text-text-secondary text-xs">–</span>
            <input className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page bg-transparent text-text-secondary text-xs min-h-9" data-testid="manager_members-members-toolbar-input-date-2"
              type="date"
              value={expiryTo}
              min={expiryFrom || undefined}
              aria-invalid={hasInvalidDateRange}
              aria-describedby={hasInvalidDateRange ? 'manager-members-date-range-error' : undefined}
              onChange={e => setExpiryRange(expiryFrom, e.target.value)}
              title={t("COPY_EXPIRY_2")}
              aria-label={t("COPY_EXPIRY_DATE_1")}
            />
          </div>
          {hasInvalidDateRange && (
            <p id="manager-members-date-range-error" role="alert" data-testid="manager_members-toolbar-date-range-error" className="text-xs font-medium text-danger-text">
              {t('TEXT_INVALID_DATE_RANGE')}
            </p>
          )}
        </div>
        {hasActiveFilters && clearFilters && (
          <button
            type="button"
            onClick={clearFilters}
            data-testid="manager_members-toolbar-clear-filters"
            className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs border border-border-input bg-card hover:bg-surface-hover rounded-xl text-text-secondary hover:text-text-primary font-semibold motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY_CLEAR_FILTERS')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
