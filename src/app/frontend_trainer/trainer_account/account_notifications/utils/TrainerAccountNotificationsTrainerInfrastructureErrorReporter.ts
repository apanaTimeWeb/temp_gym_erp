"use client";
// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
// RESPONSIBILITY: Sends sanitized Trainer error telemetry to the parent application's approved monitoring adapter without exposing diagnostics in UI.
import type { TrainerInfrastructureErrorReport } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountAccountNotificationsAuxiliaryTypes';

/**
 * @description Sends sanitized Trainer error telemetry without exposing PII or stack traces in UI.
 * @dependencies Uses module-local auxiliary report contract.
 * @edge-case Safely no-ops outside browser runtime.
 */
export function TrainerInfrastructureErrorReporter(report: TrainerInfrastructureErrorReport) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('smart-gym:trainer-error', { detail: report }));
}

export type { TrainerInfrastructureErrorReport } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountAccountNotificationsAuxiliaryTypes';
