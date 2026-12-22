"use client";
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { TrainerWorkoutAssignedMember } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansTypes';

interface TrainerCoachingWorkoutPlansSelectedChipsProps {
  selectedMemberIds: string[];
  members: TrainerWorkoutAssignedMember[];
  onRemoveMember: (id: string) => void;
  onClearAll: () => void;
}

export function TrainerCoachingWorkoutPlansSelectedChips({
  selectedMemberIds,
  members,
  onRemoveMember,
  onClearAll,
}: TrainerCoachingWorkoutPlansSelectedChipsProps) {
  const t = useTranslations('TRAINER_WORKOUT');
  if (selectedMemberIds.length === 0) return null;

  return (
    <div className="py-2 border-b border-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
          {t('TEXT_WP_SELECTED_COUNT', { count: selectedMemberIds.length })}
        </span>
        <button
          type="button"
          onClick={onClearAll}
          className="min-h-11 text-xs text-danger-text hover:underline font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-2"
        >
          {t('TEXT_WP_CLEAR_ALL')}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar p-1">
        {selectedMemberIds.map((id) => {
          const member = members.find((m) => m.id === id);
          return (
            <span
              key={id}
              className="min-h-11 inline-flex items-center gap-1 bg-primary-subtle border border-border text-primary-text text-xs font-medium ps-3 pe-1 rounded-full"
            >
              <span>{member?.name ?? id}</span>
              <button
                type="button"
                onClick={() => onRemoveMember(id)}
                aria-label={t('TEXT_WP_REMOVE_MEMBER_ARIA', { name: member?.name ?? id })}
                className="min-h-11 min-w-11 inline-flex items-center justify-center hover:text-danger-text rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
