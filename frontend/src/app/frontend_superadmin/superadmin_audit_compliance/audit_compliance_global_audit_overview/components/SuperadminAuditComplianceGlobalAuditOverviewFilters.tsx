// RESPONSIBILITY: Renders Global Audit search input, severity/actor dropdowns, and reset filters action.
'use client';
import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SUPERADMIN_AUDIT_FILTER_ALL } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';

import type {
  AuditActorFilter,
  AuditSeverityFilter,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview_filter.types';

interface FilterOption {
  value: string;
  label: string;
}

interface SuperadminAuditComplianceGlobalAuditFiltersProps {
  search: string;
  severityFilter: AuditSeverityFilter;
  actorTypeFilter: AuditActorFilter;
  severityOptions: FilterOption[];
  actorTypeOptions: FilterOption[];
  setSearch: (value: string) => void;
  setSeverityFilter: (value: AuditSeverityFilter) => void;
  setActorTypeFilter: (value: AuditActorFilter) => void;
  onResetFilters?: () => void;
}

export default function SuperadminAuditComplianceGlobalAuditOverviewFilters(
  props: SuperadminAuditComplianceGlobalAuditFiltersProps,
) {
  const t = useTranslations('superadmin_audit_compliance_global_audit');
  const isFiltered = Boolean(
    props.search ||
      props.severityFilter !== SUPERADMIN_AUDIT_FILTER_ALL ||
      props.actorTypeFilter !== SUPERADMIN_AUDIT_FILTER_ALL,
  );

  return (
    <div className="flex flex-col items-stretch justify-between gap-4 border-b border-border bg-floating p-4 sm:flex-row sm:items-center">
      <div className="relative w-full max-w-md">
        <Search
          size={18}
          strokeWidth={2}
          className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"
          aria-hidden="true"
        />
        <input
          aria-label={t('ui.search_audit_logs_abc6cb83')}
          type="search"
          placeholder={t('ui.search_by_action_actor_or_resource_0f20fc52')}
          className="min-h-11 w-full rounded-xl border border-border-input bg-input py-2 ps-10 pe-11 text-sm text-text-primary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          value={props.search}
          onChange={(event) => props.setSearch(event.target.value)}
          data-testid="superadmin-global-audit-search"
        />
        {props.search ? (
          <button
            type="button"
            onClick={() => props.setSearch('')}
            className="absolute end-1 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={t('ui.clear_search')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div
          role="group"
          aria-label={t('ui.severity_007cc954')}
          className="w-full min-h-11 rounded-xl border border-border-input bg-input sm:w-48"
        >
          <SearchableDropdown
            data-testid="superadmin-global-audit-severity-filter"
            options={props.severityOptions}
            value={props.severityFilter}
            onChange={(value) => props.setSeverityFilter(value as AuditSeverityFilter)}
            className="border-transparent bg-transparent"
          />
        </div>
        <div
          role="group"
          aria-label={t('ui.actor_origin_ip_ba2d92b2')}
          className="w-full min-h-11 rounded-xl border border-border-input bg-input sm:w-48"
        >
          <SearchableDropdown
            data-testid="superadmin-global-audit-actor-filter"
            options={props.actorTypeOptions}
            value={props.actorTypeFilter}
            onChange={(value) => props.setActorTypeFilter(value as AuditActorFilter)}
            className="border-transparent bg-transparent"
          />
        </div>
        {isFiltered ? (
          <button
            type="button"
            onClick={() => {
              if (props.onResetFilters) {
                props.onResetFilters();
              } else {
                props.setSearch('');
                props.setSeverityFilter(SUPERADMIN_AUDIT_FILTER_ALL);
                props.setActorTypeFilter(SUPERADMIN_AUDIT_FILTER_ALL);
              }
            }}
            className="min-h-11 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-text-secondary hover:bg-input hover:text-danger-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('ui.reset_filters')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
