// RESPONSIBILITY: Module-local toast and safe error-message helpers for reports_overview using sonner with deterministic ids.
import { toast } from 'sonner';

import { ManagerReportsOverviewDomainError } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewDomainError';

/**
 * @description Extracts a user-safe message for reports_overview without leaking raw transport or runtime error stacks.
 * @dependencies ManagerReportsOverviewDomainError.
 * @edge-case Non-domain errors always return the supplied localized fallback string.
 */
export function getManagerReportsOverviewErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ManagerReportsOverviewDomainError && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

/** @description Displays a deduplicated success toast via sonner. */
export function showManagerReportsOverviewSuccessToast(message: string, toastId: string): void {
  toast.success(message, { id: toastId });
}

/** @description Displays a deduplicated safe error toast via sonner. */
export function showManagerReportsOverviewErrorToast(error: unknown, toastId: string, fallback: string): void {
  toast.error(getManagerReportsOverviewErrorMessage(error, fallback), { id: toastId });
}
