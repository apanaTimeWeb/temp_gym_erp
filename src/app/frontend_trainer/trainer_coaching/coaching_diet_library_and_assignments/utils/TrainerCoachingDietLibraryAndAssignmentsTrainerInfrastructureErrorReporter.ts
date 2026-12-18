"use client";
// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
// RESPONSIBILITY: Sends sanitized Trainer error telemetry to the parent application's approved monitoring adapter without exposing diagnostics in UI.
import type { TrainerInfrastructureErrorReport } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingCoachingDietLibraryAndAssignmentsAuxiliaryTypes';

/** Sends sanitized Trainer error telemetry to the host monitoring adapter without exposing diagnostics in UI. */
export function TrainerInfrastructureErrorReporter(report: TrainerInfrastructureErrorReport) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('smart-gym:trainer-error', { detail: report }));
}

export type { TrainerInfrastructureErrorReport } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingCoachingDietLibraryAndAssignmentsAuxiliaryTypes';
