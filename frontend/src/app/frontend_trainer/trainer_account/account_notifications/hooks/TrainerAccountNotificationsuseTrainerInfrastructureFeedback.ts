// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
"use client";
// RESPONSIBILITY: Provides the single Trainer-wide success/error feedback API with stable toast deduplication IDs.
// DATA FLOW: Feature mutation result/error → useTrainerInfrastructureFeedback → @/lib/toast → Trainer-wide Toaster host.
import { useCallback } from 'react';

import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';

import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsTrainerInfrastructureUserSafeError';





/**
 * @description Provides the single Trainer-wide success/error feedback API with stable toast deduplication IDs.
 * @dependencies Feature mutation result/error → useTrainerInfrastructureFeedback → sonner → Trainer-wide Toaster host.
 * @edge-case Preserves documented loading, empty, error, accessibility, and recovery behavior without introducing undocumented business fallbacks.
 */
/**
 * @description Manages TrainerInfrastructureFeedback state and data flow for the infrastructure feature while keeping server data in TanStack Query and UI-only state at the module boundary.
 * @dependencies Uses only documented infrastructure module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, retry, URL-state, and cleanup behavior on repeated interaction.
 */
export function useTrainerInfrastructureFeedback() {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const tShell = useTranslations('TRAINER_SHELL');
  const showSuccess = useCallback((message: string, id: string) => {
    toast.success(message, { id });
  }, []);

  const showError = useCallback((error: unknown, id: string) => {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const fallback = isOffline ? t('errors.network') : tShell('TEXT_GENERIC_REQUEST_ERROR');
    const message = TrainerInfrastructureUserSafeError(error, fallback);
    toast.error(message, { id });
  }, [t, tShell]);

  return { showSuccess, showError };
}
