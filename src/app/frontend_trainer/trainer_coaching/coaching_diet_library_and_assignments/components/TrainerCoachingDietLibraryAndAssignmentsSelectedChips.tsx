"use client";
// RESPONSIBILITY: Displays removable selected member chips for multi-member diet assignment.
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TrainerLibraryAssignedMember } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

interface TrainerCoachingDietLibraryAndAssignmentsSelectedChipsProps {
  selectedMemberIds: string[];
  members: TrainerLibraryAssignedMember[];
  onRemoveMember: (id: string) => void;
  onClearAll: () => void;
}

/** Selected member chips tray with individual removal and bulk clear controls. */
export function TrainerCoachingDietLibraryAndAssignmentsSelectedChips({
  selectedMemberIds,
  members,
  onRemoveMember,
  onClearAll,
}: TrainerCoachingDietLibraryAndAssignmentsSelectedChipsProps) {
  const t = useTranslations('TRAINER_LIBRARY');
  if (selectedMemberIds.length === 0) return null;

  return (
    <div className="py-2 border-b border-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
          {t('TEXT_SELECTED_COUNT', { count: selectedMemberIds.length })}
        </span>
        <button
          type="button"
          onClick={onClearAll}
          className="min-h-11 px-2 text-xs text-danger hover:underline font-medium cursor-pointer"
        >
          {t('TEXT_CLEAR_ALL')}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scrollbar p-1">
        {selectedMemberIds.map((id) => {
          const member = members.find((m) => m.id === id);
          const displayName = member?.name ?? id;
          return (
            <span
              key={id}
              className="inline-flex items-center gap-1 bg-primary-subtle border border-border text-primary-text text-xs font-medium ps-3 pe-1 rounded-full"
            >
              <span>{displayName}</span>
              <button
                type="button"
                onClick={() => onRemoveMember(id)}
                aria-label={t('TEXT_REMOVE_SELECTED_MEMBER', { name: displayName })}
                className="min-h-11 min-w-11 inline-flex items-center justify-center hover:text-danger rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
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
