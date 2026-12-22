// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';

import { Star, User, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerPtAssignmentsTrainerWorkloadEmptyState from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/components/ManagerPtAssignmentsTrainerWorkloadEmptyState';
import { MANAGER_PT_ASSIGNMENTS_STATUS_VALUES } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/constants/manager_pt_assignments.constants';
import type { ManagerPtAssignmentsTrainerWorkloadProps } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments_trainer_workload.types';

const PT_TRAINER_WORKLOAD_COLUMN_COUNT = 4;

/** @description Renders the ManagerPtAssignmentsTrainerWorkload component for its owning Manager frontend boundary. */
export default function ManagerPtAssignmentsTrainerWorkload({ workload }: ManagerPtAssignmentsTrainerWorkloadProps) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');

  return (
    <div className="bg-card border border-border rounded-2xl flex flex-col h-full overflow-hidden shadow-card">
      <div className="px-4 sm:px-5 py-4 border-b border-border bg-overlay">
        <h2 className="text-base font-bold text-text-primary">{t('COPY_TRAINER_WORKLOAD')}</h2>
      </div>

      <div role="region" tabIndex={0} aria-label={t('TEXT_ARIA_WORKLOAD_TABLE')} className="max-h-160 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={[t('COPY_TRAINER_4'), t('COPY_CLIENTS'), t('COPY_RATING'), t('COPY_STATUS')]}>
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
              <tr>
                <th className="sticky start-0 z-10 bg-surface-highlight border-e border-border py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">{t('COPY_TRAINER_4')}</th>
                <th className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">{t('COPY_CLIENTS')}</th>
                <th className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">{t('COPY_RATING')}</th>
                <th className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-end">{t('COPY_STATUS')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {workload.length === 0 ? (
                <tr>
                  <td colSpan={PT_TRAINER_WORKLOAD_COLUMN_COUNT}>
                    <ManagerPtAssignmentsTrainerWorkloadEmptyState />
                  </td>
                </tr>
              ) : (
                workload.map((trainer) => (
                  <tr key={trainer.trainerId} className="hover:bg-surface-hover motion-safe:transition-colors group">
                    <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover motion-safe:transition-colors border-e border-border py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-input flex items-center justify-center shrink-0">
                          <User size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
                        </div>
                        <span className="text-sm font-medium text-text-primary">{trainer.trainerName}</span>
                        <CopyButton value={trainer.trainerName} />
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-sm text-text-primary font-semibold">
                        <Users size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
                        {trainer.activeClients}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-sm text-text-primary">
                        <Star size={18} strokeWidth={2} className="text-warning-text fill-warning" aria-hidden="true" />
                        {trainer.rating}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-end whitespace-nowrap">
                      <span
                        className={`text-xs font-bold px-2 py-1 rounded-full uppercase tracking-wider ${
                          trainer.status === MANAGER_PT_ASSIGNMENTS_STATUS_VALUES.FULLY_BOOKED
                            ? 'bg-danger-bg text-danger-text'
                            : 'bg-success-bg text-success-text'
                        }`}
                        data-testid="manager_pt-managerpttrainerworkload-status-badge-1"
                      >
                        {trainer.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
    </div>
  );
}
