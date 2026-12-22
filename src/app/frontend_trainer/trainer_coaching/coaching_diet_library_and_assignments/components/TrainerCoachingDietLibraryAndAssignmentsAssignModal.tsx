"use client";
// RESPONSIBILITY: Assigns one library diet plan to one or multiple trainer-owned members in batch.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckSquare, Loader2, Search, Square, Users, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import { TrainerCoachingDietLibraryAndAssignmentsSelectedChips } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsSelectedChips';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureDialogFocusTrap';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureUnsavedChangesGuard';
import {
  trainerDietAssignmentSchema,
  type TrainerDietAssignmentValues,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/schemas/TrainerCoachingDietLibraryAndAssignmentsAssignmentSchema';
import type { TrainerLibraryAssignModalProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsAssignModalProps';

/** Batch member diet assignment modal with searchable checklist, chips tray, and idempotency lifecycle. */
export default function TrainerLibraryAssignModal({
  isOpen,
  plan,
  members,
  membersLoading = false,
  membersError = false,
  onRetryMembers = () => undefined,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
  testId,
}: TrainerLibraryAssignModalProps) {
  const t = useTranslations('TRAINER_LIBRARY');
  const [memberSearch, setMemberSearch] = useState('');

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TrainerDietAssignmentValues>({
    resolver: zodResolver(trainerDietAssignmentSchema),
    defaultValues: { memberIds: [], memberId: '' },
  });

  const watchedMemberIds = useWatch({ control, name: 'memberIds', defaultValue: [] });
  const selectedMemberIds = useMemo(() => watchedMemberIds ?? [], [watchedMemberIds]);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const { begin, clear } = useTrainerInfrastructureIdempotencyKey();

  const currentActionId = plan && selectedMemberIds.length > 0 ? `assign-diet-${plan.id}-${selectedMemberIds.join('-')}` : '';
  const guardNavigation = useTrainerInfrastructureUnsavedChangesGuard(selectedMemberIds.length > 0 && !isSaving);
  useTrainerInfrastructureDialogFocusTrap({ isOpen: Boolean(isOpen && plan), dialogRef, onEscape: () => void guardNavigation(onClose) });

  // Effect contract: clear member selections and search query when switching plans or opening/closing.
  useEffect(() => {
    reset({ memberIds: [], memberId: '' });
  }, [isOpen, plan?.id, reset]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return q ? members.filter((m) => m.name.toLowerCase().includes(q)) : members;
  }, [members, memberSearch]);

  const isAllFilteredSelected = filteredMembers.length > 0 && filteredMembers.every((m) => selectedMemberIds.includes(m.id));

  const updateSelectedMembers = (next: string[]) => {
    setValue('memberIds', next, { shouldDirty: true, shouldValidate: true });
    setValue('memberId', next[0] ?? '', { shouldDirty: true });
  };

  const toggleSelectAll = () => {
    if (isAllFilteredSelected) {
      const filteredIds = new Set(filteredMembers.map((m) => m.id));
      updateSelectedMembers(selectedMemberIds.filter((id) => !filteredIds.has(id)));
    } else {
      updateSelectedMembers(Array.from(new Set([...selectedMemberIds, ...filteredMembers.map((m) => m.id)])));
    }
  };

  const toggleMember = (id: string) => {
    const next = selectedMemberIds.includes(id)
      ? selectedMemberIds.filter((item) => item !== id)
      : [...selectedMemberIds, id];
    updateSelectedMembers(next);
  };

  if (!isOpen || !plan) return null;

  const submit = handleSubmit(async ({ memberIds: validatedMemberIds }) => {
    if (!currentActionId || isSaving || validatedMemberIds.length === 0) return;
    const key = begin(currentActionId);
    try {
      await onSubmit(validatedMemberIds, key);
      clear(currentActionId);
    } catch {
      // Keep selection and key for retry.
    }
  });

  const handleClose = () => {
    if (currentActionId) clear(currentActionId);
    reset({ memberIds: [], memberId: '' });
    setMemberSearch('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 bg-overlay-backdrop flex items-center justify-center overflow-y-auto p-3 sm:p-4" role="presentation" data-testid={testId ?? 'trainer_library-assign-modal'}>
      <div ref={dialogRef} tabIndex={-1} className="my-auto w-full max-w-lg bg-overlay border border-border rounded-2xl shadow-dialog p-5 sm:p-6 max-h-dialog-desktop flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="flex items-center justify-between pb-4 border-b border-border shrink-0">
          <div>
            <h3 id={titleId} className="text-lg font-bold text-text-primary flex items-center gap-2">
              <Users size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
              {t('TEXT_ASSIGN_DIET_PLAN')}
            </h3>
            <p className="text-xs text-text-secondary mt-1">
              {t('TEXT_ASSIGN_PLAN_PREFIX')} <span className="font-semibold text-text-primary">{plan.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void guardNavigation(handleClose)}
            aria-label={t('TEXT_CLOSE_ASSIGNMENT_DIALOG')}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-lg text-text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_library-trainerlibraryassignmodal-button_1"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar py-2 space-y-3">
          <TrainerCoachingDietLibraryAndAssignmentsSelectedChips
            selectedMemberIds={selectedMemberIds}
            members={members}
            onRemoveMember={(id) => updateSelectedMembers(selectedMemberIds.filter((item) => item !== id))}
            onClearAll={() => updateSelectedMembers([])}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="trainer-library-member-search" className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {t('TEXT_MEMBER_CHECKLIST_LABEL', { member: t('TEXT_MEMBER') })}
              </label>
              {filteredMembers.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="min-h-11 px-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  {isAllFilteredSelected ? <CheckSquare size={18} strokeWidth={2} aria-hidden="true" /> : <Square size={18} strokeWidth={2} aria-hidden="true" />}
                  <span>{isAllFilteredSelected ? t('TEXT_DESELECT_ALL') : t('TEXT_SELECT_ALL')}</span>
                </button>
              )}
            </div>
            <div className="relative">
              <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
              <input
                id="trainer-library-member-search"
                type="text"
                maxLength={120}
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder={t('TEXT_SEARCH_MEMBER_BY_NAME')}
                className="w-full min-h-11 ps-10 pe-11 py-2 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {memberSearch && (
                <button
                  type="button"
                  onClick={() => setMemberSearch('')}
                  aria-label={t('TEXT_CLEAR_MEMBER_SEARCH')}
                  className="absolute end-0 top-0 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-e-lg cursor-pointer"
                >
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto border border-border rounded-xl p-2 min-h-40 max-h-60 space-y-1 custom-scrollbar">
            {membersLoading ? (
              <div className="py-8 text-center text-sm text-text-secondary flex items-center justify-center gap-2">
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                {t('TEXT_LOADING_MEMBERS')}
              </div>
            ) : membersError ? (
              <div className="py-6 text-center">
                <p className="text-sm text-danger-text">{t('TEXT_MEMBER_LOOKUP_FAILED')}</p>
                <button type="button" onClick={onRetryMembers} className="mt-2 min-h-11 px-4 rounded-lg border border-border text-xs text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
                  {t('TEXT_RETRY')}
                </button>
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-secondary">
                {memberSearch ? t('TEXT_NO_MATCHING_MEMBERS') : t('TEXT_NO_MEMBERS_AVAILABLE')}
              </div>
            ) : (
              filteredMembers.map((member) => {
                const isSelected = selectedMemberIds.includes(member.id);
                return (
                  <label
                    key={member.id}
                    className={`min-h-11 flex items-center justify-between p-2.5 rounded-lg border cursor-pointer motion-safe:transition-all ${
                      isSelected ? 'bg-primary-subtle border-border-focus text-primary-text' : 'bg-card border-transparent text-text-secondary hover:bg-input hover:text-primary-text'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleMember(member.id)}
                        className="rounded border-border-input text-text-primary focus:ring-focus-ring w-4 h-4 cursor-pointer"
                      />
                      <div className="truncate">
                        <span className="text-sm font-medium block truncate text-text-primary">{member.name}</span>
                        {member.assignedDietPlanId && (
                          <span className="text-xs text-text-secondary">{t('TEXT_CURRENT_PLAN_ASSIGNED')}</span>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-semibold text-text-primary px-2 py-0.5 rounded-full bg-input">{t('TEXT_SELECTED_BADGE')}</span>
                    )}
                  </label>
                );
              })
            )}
          </div>

          {errors.memberIds && <p role="alert" className="mt-2 text-xs text-danger-text">{t('ERR_SELECT_AT_LEAST_ONE_MEMBER')}</p>}
          {errorMessage && <p role="alert" className="text-xs text-danger-text bg-danger-bg px-3 py-2 rounded-lg mt-3" data-testid="trainer_library-library-assign_modal_control">{errorMessage}</p>}
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 border-t border-border shrink-0">
          <button
            type="button"
            onClick={() => void guardNavigation(handleClose)}
            className="min-h-11 px-4 py-2 border border-border rounded-lg text-text-secondary hover:bg-surface-hover text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_library-trainerlibraryassignmodal-button_3"
          >
            {t('TEXT_CANCEL')}
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={isSaving || membersLoading || membersError}
            className="min-h-11 inline-flex min-w-36 items-center justify-center gap-2 px-5 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold disabled:opacity-60 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_library-trainerlibraryassignmodal-button_4"
          >
            {isSaving && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
            <span>
              {isSaving
                ? t('TEXT_ASSIGNING')
                : selectedMemberIds.length > 1
                  ? t('TEXT_ASSIGN_TO_COUNT_MEMBERS', { count: selectedMemberIds.length })
                  : t('TEXT_ASSIGN')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
