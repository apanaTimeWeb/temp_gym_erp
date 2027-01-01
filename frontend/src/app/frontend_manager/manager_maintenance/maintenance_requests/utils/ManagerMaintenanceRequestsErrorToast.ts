// RESPONSIBILITY: Dispatches deterministic deduplicated toast notifications for Maintenance Requests via sonner.
'use client';

import { toast } from 'sonner';

import { getManagerMaintenanceRequestsErrorMessage } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsDomainError';

/**
 * @description Emits a deduplicated success toast via `sonner`.
 * @dependencies sonner toast primitive.
 * @edge-case Uses deterministic `id` to prevent stacked duplicate notifications on rapid retries.
 */
export function showManagerMaintenanceRequestsSuccessToast(message: string, id: string): void {
  toast.success(message, { id });
}

/**
 * @description Emits a deduplicated error toast with safe domain-error extraction via `sonner`.
 * @dependencies sonner toast primitive and local domain error mapper.
 * @edge-case Never displays raw runtime Error messages or stack traces.
 */
export function showManagerMaintenanceRequestsErrorToast(
  error: unknown,
  id: string,
  fallback: string,
): void {
  toast.error(getManagerMaintenanceRequestsErrorMessage(error, fallback), { id });
}
