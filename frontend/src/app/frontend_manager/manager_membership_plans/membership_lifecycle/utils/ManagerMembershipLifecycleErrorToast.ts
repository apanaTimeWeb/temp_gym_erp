// RESPONSIBILITY: Dispatches deterministic deduplicated toast notifications for membership_lifecycle via sonner.
'use client';

import { toast } from 'sonner';

import { getManagerMembershipLifecycleErrorMessage } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleDomainError';

/** Emits a deduplicated success toast via `sonner`. */
export function showManagerMembershipLifecycleSuccessToast(message: string, id: string): void {
  toast.success(message, { id });
}

/** Emits a deduplicated error toast with safe domain-error extraction via `sonner`. */
export function showManagerMembershipLifecycleErrorToast(
  error: unknown,
  id: string,
  fallback: string,
): void {
  toast.error(getManagerMembershipLifecycleErrorMessage(error, fallback), { id });
}
