// RESPONSIBILITY: Dispatches deterministic deduplicated toast notifications for Inquiries Pipeline via sonner.
'use client';

import { toast } from 'sonner';

import { getManagerInquiriesPipelineErrorMessage } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineDomainError';

/**
 * @description Emits a deduplicated error toast with safe domain-error extraction via `sonner`.
 * @dependencies sonner toast primitive and local domain error mapper.
 * @edge-case Never displays raw runtime Error messages or stack traces.
 */
export function showManagerInquiriesPipelineErrorToast(error: unknown, id: string, fallback: string): void {
  toast.error(getManagerInquiriesPipelineErrorMessage(error, fallback), { id });
}

/**
 * @description Emits a deduplicated success toast via `sonner`.
 * @dependencies sonner toast primitive.
 * @edge-case Uses deterministic `id` to prevent stacked duplicate notifications on rapid retries.
 */
export function showManagerInquiriesPipelineSuccessToast(message: string, id: string): void {
  toast.success(message, { id });
}
