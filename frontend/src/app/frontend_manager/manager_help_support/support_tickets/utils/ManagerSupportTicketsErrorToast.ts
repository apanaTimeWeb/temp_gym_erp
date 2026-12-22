// RESPONSIBILITY: Dispatches deterministic deduplicated toast notifications for Support Tickets via sonner.
'use client';

import { toast } from 'sonner';

import { getManagerSupportTicketsErrorMessage } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsDomainError';

/**
 * @description Emits a deduplicated success toast via `sonner`.
 * @dependencies sonner toast primitive.
 * @edge-case Uses deterministic `id` to prevent stacked duplicate notifications on rapid retries.
 */
export function showManagerSupportTicketsSuccessToast(message: string, id: string): void {
  toast.success(message, { id });
}

/**
 * @description Emits a deduplicated error toast with safe domain-error extraction via `sonner`.
 * @dependencies sonner toast primitive and local domain error mapper.
 * @edge-case Never displays raw runtime Error messages or stack traces.
 */
export function showManagerSupportTicketsErrorToast(error: unknown, id: string, fallback: string): void {
  toast.error(getManagerSupportTicketsErrorMessage(error, fallback), { id });
}
