// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';

import { useTranslations } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';

import { MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline.constants';
import { INQUIRIES_TABLE_HEADER_KEYS } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_shared.constants';
import ManagerInquiriesPipelineTableRow from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineTableRow';
import ManagerInquiriesPipelineEmptyState from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineEmptyState';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';

const TABLE_COLUMN_COUNT = 6;

/** @description Renders the ManagerInquiriesPipelineTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (8 documented module/import dependencies).. @edge-case Preserves error state. */
export default function ManagerInquiriesPipelineTable() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');

  const {
    inquiries, isPending, isError, errorMessage, search, statusFilter, dateFilter, currentPage, setCurrentPage,
    hasActiveFilters, clearFilters, openEdit, openMsg, deleteInquiry, updateStatus, totalInquiries, refresh } = useManagerInquiriesPipelineLogic();

  const totalPages = Math.ceil(totalInquiries / MANAGER_ITEMS_PER_PAGE);

  const MANAGER_SKELETON_ROWS = ['skeleton-1', 'skeleton-2', 'skeleton-3', 'skeleton-4', 'skeleton-5'];

  if (isPending) {
    return (
      <div className="bg-card rounded-2xl shadow-card border border-border overflow-hidden flex flex-col min-h-96">
        <div className="max-h-160 overflow-auto" role="region" aria-label={t('COPY_INQUIRIES')} tabIndex={0}>
          <ManagerInfrastructureResponsiveTable labels={INQUIRIES_TABLE_HEADER_KEYS.map((labelKey) => t(labelKey))}>
            <table className="w-full text-start border-collapse">
              <thead className="sticky top-0 z-20 bg-surface-highlight border-b border-border">
                <tr>
                  {INQUIRIES_TABLE_HEADER_KEYS.map((labelKey) => (
                    <th key={labelKey} className="text-start text-xs font-semibold text-text-secondary uppercase tracking-wider px-5 py-3 whitespace-nowrap">
                      {t(labelKey)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {MANAGER_SKELETON_ROWS.map((key) => (
                  <tr key={key} className="motion-safe:animate-pulse">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-input"></div>
                        <div className="h-4 bg-input rounded w-24"></div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-4 bg-input rounded w-32"></div></td>
                    <td className="px-5 py-4"><div className="h-4 bg-input rounded w-16"></div></td>
                    <td className="px-5 py-4"><div className="h-8 bg-input rounded-lg w-28"></div></td>
                    <td className="px-5 py-4"><div className="h-4 bg-input rounded w-20"></div></td>
                    <td className="px-5 py-4"><div className="h-8 bg-input rounded-lg w-32"></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ManagerInfrastructureResponsiveTable>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-card rounded-2xl shadow-card border border-danger overflow-hidden flex flex-col h-full min-h-96 justify-center items-center py-16 text-center space-y-2">
        <p role="alert" aria-live="assertive" className="text-danger-text font-medium">{errorMessage || t("TEXT_GENERIC_ERROR")}</p>
        <p className="text-sm text-text-secondary">{t("COPY_CHECK_CONNECTION_TRY_AGAIN")}</p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-2 min-h-11 min-w-11 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover text-sm font-semibold motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t("COPY_TRY_AGAIN")}
        </button>
      </div>
    );
  }

  return (
    <div className="relative bg-card rounded-2xl shadow-card border border-border overflow-hidden flex flex-col">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-info via-primary to-transparent z-30" />
      <div className="max-h-160 overflow-auto" role="region" aria-label={t('COPY_INQUIRIES')} tabIndex={0}>
        <ManagerInfrastructureResponsiveTable labels={INQUIRIES_TABLE_HEADER_KEYS.map((labelKey) => t(labelKey))}>
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-20 bg-surface-highlight border-b border-border shadow-card">
              <tr>
                {INQUIRIES_TABLE_HEADER_KEYS.map((labelKey) => (
                  <th key={labelKey} className="text-start text-xs font-semibold text-text-secondary uppercase tracking-wider px-5 py-3 whitespace-nowrap">
                    {t(labelKey)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {inquiries.map((inq, mapIndex) => (
                <ManagerInquiriesPipelineTableRow
                  key={inq.id}
                  inq={inq}
                  mapIndex={mapIndex}
                  openEdit={openEdit}
                  openMsg={openMsg}
                  deleteInquiry={deleteInquiry}
                  updateStatus={updateStatus}
                />
              ))}
              {inquiries.length === 0 && !isPending && !isError && (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT}>
                    <ManagerInquiriesPipelineEmptyState
                      hasFilters={hasActiveFilters ?? (Boolean(search) || statusFilter !== MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.ALL_FILTER || dateFilter !== 'all')}
                      onClearFilters={clearFilters}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
      <div className="border-t border-border px-4 py-3 bg-card">
        <ManagerPagination data-testid="manager_inquiries-managerinquiriestable-managerpagination-2"
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalInquiries}
          itemsPerPage={MANAGER_ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
