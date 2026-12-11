"use client";
// RESPONSIBILITY: Orchestrates the Trainer Diet Library query state and feature-local presentation components.
// DATA FLOW: URL filter state → useTrainerLibraryLogic → TanStack Query/API → TrainerLibraryDietGrid/TrainerLibraryTabs.
import { useState } from 'react';
import { X } from 'lucide-react';

import type { TrainerLibraryDietPlan } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

import { useTranslations } from 'next-intl';

import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureUserSafeError';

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
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
/**
 * @description Owns the library feature UI responsibility represented by TrainerLibraryMain, keeping feature behavior, state, and data ownership inside the Trainer module.
 * @dependencies Uses only documented library module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
export default function TrainerLibraryMain() {
  const t = useTranslations('TRAINER_LIBRARY');
  const logic = useTrainerLibraryLogic();
  const assignment = useTrainerLibraryAssignment();
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignmentPlan, setAssignmentPlan] = useState<TrainerLibraryDietPlan | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const showFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => {
      setFeedbackMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };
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
    <div className="min-h-full pb-10 bg-page text-text-primary">
      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-emerald-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0C261F] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#10B981] via-[#34D399] to-transparent" />
          <h1 className="text-page-title font-extrabold text-text-primary">{t("TEXT_DIET_PLANS")}</h1>
          <p className="text-sm text-secondary mt-1">Create balanced nutrition protocols, macro targets, and meal plans for your trainees.</p>
        </div>
        <div className="space-y-4">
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
          {feedbackMessage && (
            <div role="status" className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-600 dark:text-emerald-300 flex items-center justify-between gap-2">
              <span>{feedbackMessage}</span>
              <button type="button" onClick={() => setFeedbackMessage(null)} aria-label="Dismiss message" className="p-1 rounded hover:bg-emerald-500/20 cursor-pointer">
                <X size={14} />
              </button>
            </div>
          )}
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
          showFeedback(formDietPlan ? 'Diet plan updated successfully.' : 'Diet plan created successfully.');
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
            showFeedback(`Deletion request sent for ${deleteRequestPlan.name}.`);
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
          try {
            await Promise.all(
              memberIds.map((memberId, idx) =>
                assignment.assignDietPlan({
                  memberId,
                  dietPlanId: assignmentPlan.id,
                  idempotencyKey: `${idempotencyKey}-${idx}`,
                })
              )
            );
            setShowAssignModal(false);
            setAssignmentPlan(null);
            showFeedback(`Assigned ${assignmentPlan.name} to ${memberIds.length} member${memberIds.length > 1 ? 's' : ''}.`);
          } catch {
            // Mutation state owns the visible error; keep the modal and selected member for retry.
          }
        }} testId="trainer-library-library-main-edit" />
    </div>
  );
}
