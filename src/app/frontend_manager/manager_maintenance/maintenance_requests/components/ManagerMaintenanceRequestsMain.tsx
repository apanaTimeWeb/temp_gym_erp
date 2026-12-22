// RESPONSIBILITY: Orchestrates the maintenance route shell, section error boundary, and create modal lifecycle.
'use client';
import { useState } from 'react';

import { Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerMaintenanceRequestsContent from '@/app/frontend_manager/manager_maintenance/maintenance_requests/components/ManagerMaintenanceRequestsContent';
import { ManagerMaintenanceRequestsLogIssueModal } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/components/ManagerMaintenanceRequestsLogIssueModal';
import { ManagerMaintenanceRequestsSectionBoundary } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/components/ManagerMaintenanceRequestsSectionBoundary';
import { useManagerMaintenanceRequestsLogic } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsLogic';

/**
 * @description Orchestrates the maintenance route shell, modal lifecycle, section error boundary, and module-owned data hook.
 * @dependencies Uses only the maintenance feature hook plus module-owned create modal, content, and error boundary components.
 * @edge-case Keeps retry, empty, error, section-crash recovery, and mutation states delegated safely without breaking modal open/close behavior.
 */
export default function ManagerMaintenanceRequestsMain() {
  const t = useTranslations('MANAGER_MAINTENANCE_REQUESTS');
  const locale = useLocale();
  const { tickets, isPending, isError, error, reload, createTicket, resolveTicket, createError, isResolving } = useManagerMaintenanceRequestsLogic();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <h1 className="relative min-w-0 text-page-title font-extrabold text-text-primary">{t('COPY_MAINTENANCE')}</h1>
          <button
            data-testid="manager_maintenance-managermaintenancemain-button-log-issue"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setIsModalOpen(true)}
            className="relative inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover shadow-card motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer w-full sm:w-auto shrink-0"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_LOG_ISSUE')}
          </button>
        </div>
        <ManagerMaintenanceRequestsSectionBoundary
          title={t('BOUNDARY_TITLE')}
          message={t('BOUNDARY_MESSAGE')}
          retryLabel={t('BOUNDARY_RETRY')}
          onRetry={() => void reload()}
        >
          <ManagerMaintenanceRequestsContent
            tickets={tickets}
            isPending={isPending}
            isError={isError}
            error={error}
            reload={reload}
            resolveTicket={resolveTicket}
            isResolving={isResolving}
            locale={locale}
          />
        </ManagerMaintenanceRequestsSectionBoundary>
      </div>
      {isModalOpen && (
        <ManagerMaintenanceRequestsLogIssueModal
          onClose={() => setIsModalOpen(false)}
          onSubmit={createTicket}
          submitError={createError}
        />
      )}
    </div>
  );
}
