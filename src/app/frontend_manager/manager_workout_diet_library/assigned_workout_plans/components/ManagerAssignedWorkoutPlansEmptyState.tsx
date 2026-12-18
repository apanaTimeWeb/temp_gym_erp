// RESPONSIBILITY: Presents the assigned workout plans zero-result state; query state and assignment rules remain with the parent.
'use client';
import { Dumbbell } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** @description Accessible empty state for assigned workout plans. */
export default function ManagerAssignedWorkoutPlansEmptyState() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  return (
    <div
      data-testid="manager-assigned-workout-plans-empty-state"
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-center shadow-card"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-text-secondary">
        <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-text-secondary">{t('COPY_NO_ASSIGNED_PLANS')}</p>
    </div>
  );
}
