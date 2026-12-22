// RESPONSIBILITY: Renders ManagerTrainerScheduleTrainerCardsView's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Clock, CalendarDays, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerTooltip from '@/components/ui/manager_tooltip/ManagerTooltip';

import { SHIFT_DAYS, SHIFT_STATUS_STYLES } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule_shared.constants';
import { ManagerTrainerScheduleDisplayValue } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleFormatters';
import { useManagerTrainerScheduleLogic } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleLogic';
import type { ManagerTrainerScheduleTrainerCardProps } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule_trainer_card.types';




/** @description Renders the ManagerTrainerScheduleTrainerCardsView component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (3 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerTrainerScheduleTrainerCardsView({ trainer }: ManagerTrainerScheduleTrainerCardProps) {
  const t = useTranslations('MANAGER_TRAINER_SCHEDULE');

  const { openAddShift } = useManagerTrainerScheduleLogic();

  return (
    <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 space-y-4 shadow-card hover:border-primary motion-safe:transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-text-primary truncate">{trainer.trainerName}</p>
          <p className="text-xs text-text-secondary truncate">{ManagerTrainerScheduleDisplayValue(trainer.trainerRole)}</p>
        </div>
        <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${trainer.isActive ? 'bg-success-bg text-success-text' : 'bg-input text-text-secondary'}`} data-testid="manager_schedule-managerscheduletrainercard-status-badge-1">
          {trainer.isActive ? t('COPY_ACTIVE') : t('COPY_INACTIVE')}
        </span>
      </div>

      {/* Stats */}
      <div className="flex flex-wrap gap-4 text-xs text-text-secondary">
        <span className="flex items-center gap-1"><CalendarDays size={18} strokeWidth={2} data-testid="manager_schedule-managerscheduletrainercard-interactive" aria-hidden="true" />{trainer.totalShiftsPerWeek} {t("COPY_SHIFTS_WK")}</span>
        <span className="flex items-center gap-1"><Clock size={18} strokeWidth={2} aria-hidden="true" />{trainer.totalHoursPerWeek} {t("COPY_H_WK")}</span>
      </div>

      {/* Day dots */}
      <div className="flex flex-wrap gap-1.5">
        {SHIFT_DAYS.map(day => {
          const shift = trainer.shifts.find(s => s.day === day);
          const styles = shift ? SHIFT_STATUS_STYLES[shift.status] : null;
          const label = shift ? `${day}: ${shift.startTime}–${shift.endTime} (${shift.status})` : `${day}: ${t('TEXT_NO_SHIFT')}`;
          return (
            <ManagerTooltip key={day} content={label}>
              <div
                aria-label={label}
                className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold cursor-default ${
                  styles ? `${styles.bg} ${styles.text}` : 'bg-input text-text-secondary'
                }`}
              >
                {day[0]}
              </div>
            </ManagerTooltip>
          );
        })}
      </div>

      {/* Add shift CTA */}
      <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-text-secondary border border-dashed border-border rounded-lg hover:border-primary hover:text-primary-text cursor-pointer motion-safe:transition-colors" data-testid="manager_schedule-manager-schedule-trainer-card-button-add"
        onClick={() => openAddShift(trainer.trainerId)}
        
       type="button">
        <Plus size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_ADD_SHIFT")}</button>
    </div>
  );
}
