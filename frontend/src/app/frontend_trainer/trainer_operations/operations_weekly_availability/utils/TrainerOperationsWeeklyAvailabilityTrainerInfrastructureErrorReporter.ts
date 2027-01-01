"use client";
// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
// RESPONSIBILITY: Sends sanitized Trainer error telemetry to the parent application's approved monitoring adapter without exposing diagnostics in UI.
import type { TrainerInfrastructureErrorReport } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/types/TrainerOperationsOperationsWeeklyAvailabilityAuxiliaryTypes';

/**
 * @description Sends sanitized Trainer error telemetry to the parent application's approved monitoring adapter without exposing diagnostics in UI.
 * @dependencies Uses only the module-owned dependencies declared by this artifact.
 * @edge-case Preserves documented loading, empty, error, accessibility, and recovery behavior without introducing undocumented business fallbacks.
 */
export function TrainerInfrastructureErrorReporter(report: TrainerInfrastructureErrorReport) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('smart-gym:trainer-error', { detail: report }));
}

export type { TrainerInfrastructureErrorReport } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/types/TrainerOperationsOperationsWeeklyAvailabilityAuxiliaryTypes';
