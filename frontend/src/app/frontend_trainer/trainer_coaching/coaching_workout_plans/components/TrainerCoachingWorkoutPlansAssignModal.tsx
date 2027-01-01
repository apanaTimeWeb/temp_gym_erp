"use client";
// RESPONSIBILITY: Assigns a workout plan to one or multiple members in batch via module-owned query hooks.
import { useId, useMemo, useRef, useState } from 'react';
import { X, Loader2, Search, CheckSquare, Square, Dumbbell } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureUnsavedChangesGuard';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureDialogFocusTrap';
import { useTrainerWorkoutAssignedMembersQuery } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/useTrainerCoachingWorkoutPlansQuery';
import { TrainerCoachingWorkoutPlansSelectedChips } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansSelectedChips';
import type { TrainerWorkoutWorkout } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansTypes';

export interface TrainerWorkoutAssignModalProps {
  isOpen: boolean;
  plan: TrainerWorkoutWorkout | null;
  onClose: () => void;
  onSubmit: (memberIds: string[], idempotencyKey: string) => Promise<void>;
  isSaving?: boolean;
}

export default function TrainerWorkoutAssignModal({
  isOpen,
  plan,
  onClose,
  onSubmit,
  isSaving = false,
}: TrainerWorkoutAssignModalProps) {
  if (!isOpen || !plan) return null;
  return <AssignModalContent key={plan.id} plan={plan} onClose={onClose} onSubmit={onSubmit} isSaving={isSaving} />;
}

function AssignModalContent({
  plan,
  onClose,
  onSubmit,
  isSaving,
}: {
  plan: TrainerWorkoutWorkout;
  onClose: () => void;
  onSubmit: (memberIds: string[], idempotencyKey: string) => Promise<void>;
  isSaving: boolean;
}) {
  const t = useTranslations('TRAINER_WORKOUT');
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const {
    data: fetchedMembers,
    isPending: isLoadingMembers,
    isError: membersError,
    refetch: refetchMembers,
  } = useTrainerWorkoutAssignedMembersQuery(true);
  const members = useMemo(() => fetchedMembers ?? [], [fetchedMembers]);

  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const { begin, clear } = useTrainerInfrastructureIdempotencyKey();

  const currentActionId = selectedMemberIds.length > 0
    ? `assign-workout-${plan.id}-${selectedMemberIds.join('-')}`
    : '';

  const guardNavigation = useTrainerInfrastructureUnsavedChangesGuard(selectedMemberIds.length > 0 && !isSaving);
  useTrainerInfrastructureDialogFocusTrap({ isOpen: true, dialogRef, onEscape: () => void guardNavigation(onClose) });

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => m.name.toLowerCase().includes(q));
  }, [members, memberSearch]);

  const isAllFilteredSelected = filteredMembers.length > 0 && filteredMembers.every((m) => selectedMemberIds.includes(m.id));

  const toggleSelectAll = () => {
    if (isAllFilteredSelected) {
      const filteredIds = new Set(filteredMembers.map((m) => m.id));
      setSelectedMemberIds((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      setSelectedMemberIds((prev) => Array.from(new Set([...prev, ...filteredMembers.map((m) => m.id)])));
    }
  };

  const toggleMember = (id: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const removeMember = (id: string) => {
    setSelectedMemberIds((prev) => prev.filter((item) => item !== id));
  };

  const actionCleanup = () => {
    if (currentActionId) clear(currentActionId);
    setSelectedMemberIds([]);
    setMemberSearch('');
  };

  const handleSubmit = async () => {
    if (!currentActionId || isSaving || selectedMemberIds.length === 0) return;
    const key = begin(currentActionId);
    try {
      await onSubmit(selectedMemberIds, key);
      actionCleanup();
    } catch {
      // Keep selection for retry
    }
  };

  const handleClose = () => {
    actionCleanup();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 bg-overlay-backdrop flex items-center justify-center overflow-y-auto p-4" role="presentation" data-testid="trainer_workout-assign-modal">
      <div ref={dialogRef} tabIndex={-1} className="my-auto w-full max-w-lg bg-overlay border border-border rounded-2xl shadow-dialog p-5 sm:p-6 max-h-dialog-desktop flex flex-col overflow-hidden" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="flex items-center justify-between pb-4 border-b border-border shrink-0">
          <div>
            <h3 id={titleId} className="text-lg font-bold text-text-primary flex items-center gap-2">
              <Dumbbell size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
              {t('TEXT_WP_ASSIGN_TITLE')}
            </h3>
            <p className="text-xs text-text-secondary mt-1">
              {t('TEXT_WP_PLAN_LABEL')} <span className="font-semibold text-text-primary">{plan.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void guardNavigation(handleClose)}
            aria-label={t('TEXT_WP_CLOSE_ASSIGN_ARIA')}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-lg text-text-secondary hover:text-primary-text hover:bg-primary-subtle motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_workout-assignmodal-button-close"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar py-2 space-y-3">
          <TrainerCoachingWorkoutPlansSelectedChips
            selectedMemberIds={selectedMemberIds}
            members={members}
            onRemoveMember={removeMember}
            onClearAll={() => setSelectedMemberIds([])}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="trainer-workout-member-search" className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {t('TEXT_WP_MEMBERS_CHECKLIST')}
              </label>
              {filteredMembers.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="min-h-11 inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-2 cursor-pointer"
                >
                  {isAllFilteredSelected ? <CheckSquare size={18} strokeWidth={2} aria-hidden="true" /> : <Square size={18} strokeWidth={2} aria-hidden="true" />}
                  {isAllFilteredSelected ? t('TEXT_WP_DESELECT_ALL') : t('TEXT_WP_SELECT_ALL')}
                </button>
              )}
            </div>
            <div className="relative">
              <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
              <input
                id="trainer-workout-member-search"
                type="text"
                maxLength={120}
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder={t('TEXT_WP_SEARCH_MEMBER_PLACEHOLDER')}
                className="w-full min-h-11 ps-10 pe-11 py-2 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {memberSearch && (
                <button
                  type="button"
                  onClick={() => setMemberSearch('')}
                  aria-label={t('TEXT_WP_CLEAR_MEMBER_SEARCH_ARIA')}
                  className="min-w-11 min-h-11 inline-flex items-center justify-center absolute end-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto border border-border rounded-xl p-2 min-h-40 max-h-60 space-y-1 custom-scrollbar">
            {isLoadingMembers ? (
              <div className="py-8 text-center text-sm text-text-secondary flex items-center justify-center gap-2">
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                {t('TEXT_WP_LOADING_MEMBERS')}
              </div>
            ) : membersError ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-sm text-danger-text">{t('TEXT_WP_UNABLE_TO_LOAD_MEMBERS')}</p>
                <button
                  type="button"
                  onClick={() => void refetchMembers()}
                  className="min-h-11 rounded-lg border border-border bg-input px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {t('TEXT_RETRY')}
                </button>
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-secondary">
                {memberSearch ? t('TEXT_WP_NO_MATCHING_MEMBERS') : t('TEXT_WP_NO_MEMBERS_AVAILABLE')}
              </div>
            ) : (
              filteredMembers.map((member) => {
                const isSelected = selectedMemberIds.includes(member.id);
                return (
                  <label
                    key={member.id}
                    className={`min-h-11 flex items-center justify-between p-2.5 rounded-lg border cursor-pointer motion-safe:transition-colors ${
                      isSelected
                        ? 'bg-primary-subtle border-border-focus text-primary-text'
                        : 'bg-card border-transparent text-text-secondary hover:bg-input hover:text-text-primary'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleMember(member.id)}
                        className="rounded border-border-input text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4 cursor-pointer"
                      />
                      <span className="text-sm font-medium block truncate text-text-primary">{member.name}</span>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-semibold text-text-primary px-2 py-0.5 rounded-full bg-input">
                        {t('TEXT_WP_SELECTED_BADGE')}
                      </span>
                    )}
                  </label>
                );
              })
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 border-t border-border shrink-0">
          <button
            type="button"
            onClick={() => void guardNavigation(handleClose)}
            className="min-h-11 px-4 py-2 border border-border rounded-lg text-text-secondary hover:bg-primary-subtle text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_workout-assignmodal-button-cancel"
          >
            {t('TEXT_CANCEL')}
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={selectedMemberIds.length === 0 || isSaving || isLoadingMembers}
            className="min-h-11 inline-flex min-w-36 items-center justify-center gap-2 px-5 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold disabled:opacity-60 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_workout-assignmodal-button-submit"
          >
            {isSaving && <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" />}
            <span>
              {isSaving
                ? t('TEXT_WP_ASSIGNING')
                : selectedMemberIds.length > 1
                  ? t('TEXT_WP_ASSIGN_N_MEMBERS', { count: selectedMemberIds.length })
                  : t('TEXT_WP_ASSIGN_PLAN_BTN')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
