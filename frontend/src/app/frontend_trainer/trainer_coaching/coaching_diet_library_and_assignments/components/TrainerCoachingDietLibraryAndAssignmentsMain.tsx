"use client";
// RESPONSIBILITY: Orchestrates the Trainer Diet Library query state and feature-local presentation components.
// DATA FLOW: URL filter state → useTrainerLibraryLogic → TanStack Query/API → TrainerLibraryDietGrid/TrainerLibraryTabs.
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

import type { TrainerLibraryDietPlan } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

import { useTranslations } from 'next-intl';

import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureUserSafeError';

import TrainerLibraryLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsLocalProviders';
import TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary';
import TrainerLibraryAssignModal from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsAssignModal';

import TrainerLibraryDietGrid from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsDietGrid';

import TrainerLibraryDietModal from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsDietModal';
import TrainerLibraryDietFormModal from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsDietFormModal';
import TrainerLibraryDeleteRequestModal from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsDeleteRequestModal';

import TrainerLibraryTabs from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsTabs';

import { useTrainerLibraryAssignment } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/useTrainerCoachingDietLibraryAndAssignmentsAssignment';

import { useTrainerLibraryLogic } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/useTrainerCoachingDietLibraryAndAssignmentsLogic';





/**
 * @description Orchestrates the Trainer Diet Library query state and feature-local presentation components.
 * @dependencies URL filter state → useTrainerLibraryLogic → TanStack Query/API → TrainerLibraryDietGrid/TrainerLibraryTabs.
 * @edge-case Preserves documented loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
export default function TrainerLibraryMain() {
  const t = useTranslations('TRAINER_LIBRARY');
  const logic = useTrainerLibraryLogic();
  const assignment = useTrainerLibraryAssignment();
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignmentPlan, setAssignmentPlan] = useState<TrainerLibraryDietPlan | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const memberAssignKeysRef = useRef<Map<string, string>>(new Map());

  // Effect contract: auto-dismiss transient feedback banner cleanly without leaked timers.
  useEffect(() => {
    if (!feedbackMessage) return undefined;
    const timerId = window.setTimeout(() => setFeedbackMessage(null), 3500);
    return () => window.clearTimeout(timerId);
  }, [feedbackMessage]);

  const showFeedback = (msg: string) => setFeedbackMessage(msg);
  const {
    dietPlans,
    totalDietPlans,
    isPending,
    isError,
    search,
    filterGoal,
    sortBy,
    sortDirection,
    setSort,
    currentPage,
    setSearch,
    setFilterGoal,
    setCurrentPage,
    loadAll,
    showDietModal,
    editDietData,
    openEditDiet,
    closeDietModal,
    showFormModal,
    formDietPlan,
    templateDietPlan,
    openCreateDiet,
    openEditPlan,
    openDuplicatePlan,
    closeFormModal,
    showDeleteRequestModal,
    deleteRequestPlan,
    openDeleteRequest,
    closeDeleteRequestModal,
    saveDietPlan,
    requestDietPlanDeletion,
    isSavingPlan,
    saveErrorMessage,
  } = logic;

  return (
    <TrainerLibraryLocalProviders>
      <div className="min-h-full pb-10 bg-page text-text-primary">
      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <h1 className="text-page-title font-extrabold text-text-primary">{t("TEXT_DIET_PLANS")}</h1>
          <p className="text-sm text-text-secondary mt-1">{t("TEXT_DIET_LIBRARY_SUBTITLE")}</p>
        </div>
        <div className="space-y-4">
          <TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary
            sectionName="filters"
            title={t('TEXT_SECTION_ERROR_TITLE')}
            description={t('TEXT_SECTION_ERROR_DESCRIPTION')}
            retryLabel={t('TEXT_RETRY')}
            onRetry={() => void loadAll()}
          >
            <TrainerLibraryTabs
              search={search}
              setSearch={setSearch}
              filterGoal={filterGoal}
              setFilterGoal={setFilterGoal}
              sortBy={sortBy}
              sortDirection={sortDirection}
              onSortChange={setSort}
              onRefresh={loadAll}
              onCreate={openCreateDiet}
            />
          </TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary>
          {feedbackMessage && (
            <div role="status" className="rounded-xl border border-border bg-success-bg px-4 py-2.5 text-sm font-medium text-success-text flex items-center justify-between gap-2">
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                aria-label={t("TEXT_DISMISS_DIET_FEEDBACK")}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-surface-hover cursor-pointer"
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          )}
          <TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary
            sectionName="diet-grid"
            title={t('TEXT_SECTION_ERROR_TITLE')}
            description={t('TEXT_SECTION_ERROR_DESCRIPTION')}
            retryLabel={t('TEXT_RETRY')}
            onRetry={() => void loadAll()}
          >
            <div className="bg-card rounded-2xl shadow-card border border-border overflow-hidden p-4 sm:p-5">
              <TrainerLibraryDietGrid
                dietPlans={dietPlans}
                totalDietPlans={totalDietPlans}
                currentPage={currentPage}
                isPending={isPending}
                isError={isError}
                search={search}
                onPageChange={setCurrentPage}
                onViewDiet={openEditDiet}
                onRetry={() => void loadAll()}
              />
            </div>
          </TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary>
        </div>
      </div>
      <TrainerLibraryDietModal
        isOpen={showDietModal}
        plan={editDietData}
        onClose={closeDietModal}
        onAssign={() => { setAssignmentPlan(editDietData); closeDietModal(); setShowAssignModal(true); }}
        onEdit={() => {
          if (editDietData) {
            closeDietModal();
            openEditPlan(editDietData);
          }
        }}
        onDuplicate={() => {
          if (editDietData && openDuplicatePlan) {
            closeDietModal();
            openDuplicatePlan(editDietData);
          }
        }}
        onRequestDelete={() => {
          if (editDietData) {
            openDeleteRequest(editDietData);
          }
        }}
      />
      <TrainerLibraryDietFormModal
        isOpen={showFormModal}
        plan={formDietPlan}
        templatePlan={templateDietPlan}
        isSaving={isSavingPlan}
        errorMessage={saveErrorMessage}
        onClose={closeFormModal}
        onSubmit={async (values, idempotencyKey) => {
          await saveDietPlan(values, idempotencyKey);
          showFeedback(formDietPlan ? t('TEXT_DIET_UPDATED_SUCCESS') : t('TEXT_DIET_CREATED_SUCCESS'));
        }}
      />
      <TrainerLibraryDeleteRequestModal
        isOpen={showDeleteRequestModal}
        plan={deleteRequestPlan}
        isSaving={isSavingPlan}
        errorMessage={saveErrorMessage}
        onClose={closeDeleteRequestModal}
        onSubmit={async (reason, idempotencyKey) => {
          if (deleteRequestPlan) {
            await requestDietPlanDeletion(deleteRequestPlan.id, reason, idempotencyKey);
            showFeedback(t('TEXT_DELETION_REQUEST_SENT', { name: deleteRequestPlan.name }));
          }
        }}
      />
      <TrainerLibraryAssignModal
        isOpen={showAssignModal}
        plan={assignmentPlan}
        members={assignment.membersQuery.data ?? []}
        membersLoading={assignment.membersQuery.isPending}
        membersError={assignment.membersQuery.isError}
        onRetryMembers={() => void assignment.membersQuery.refetch()}
        isSaving={assignment.isSaving}
        errorMessage={assignment.isError ? TrainerInfrastructureUserSafeError(assignment.error, t('TEXT_GENERIC_REQUEST_ERROR')) : undefined}
        onClose={() => { setShowAssignModal(false); setAssignmentPlan(null); }}
            onSubmit={async (memberIds, idempotencyKey) => {
              if (!assignmentPlan || memberIds.length === 0) return;
              const keysForBatch = memberIds.map((memberId) => {
                const slot = `${idempotencyKey}:${memberId}`;
                const existing = memberAssignKeysRef.current.get(slot);
                if (existing) return existing;
                const generated = crypto.randomUUID();
                memberAssignKeysRef.current.set(slot, generated);
                return generated;
              });
              await Promise.all(
                memberIds.map((memberId, idx) =>
                  assignment.assignDietPlan({
                    memberId,
                    dietPlanId: assignmentPlan.id,
                    idempotencyKey: keysForBatch[idx]!,
                  }),
                ),
              );
              for (const memberId of memberIds) {
                memberAssignKeysRef.current.delete(`${idempotencyKey}:${memberId}`);
              }
              setShowAssignModal(false);
              setAssignmentPlan(null);
              showFeedback(t('TEXT_ASSIGNED_MEMBERS_SUMMARY', { name: assignmentPlan.name, count: memberIds.length }));
            }} testId="trainer-library-library-main-edit" />
      </div>
    </TrainerLibraryLocalProviders>
  );
}
