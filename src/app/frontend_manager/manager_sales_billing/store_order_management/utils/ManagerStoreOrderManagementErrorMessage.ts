// RESPONSIBILITY: Returns a safe plain-text domain error message or localized fallback for store_order_management.
import { ManagerStoreOrderManagementDomainError } from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreOrderManagementDomainError';

/**
 * @description Ensures raw transport or runtime error stacks are never surfaced to users.
 * @dependencies ManagerStoreOrderManagementDomainError.
 */
export function getManagerStoreOrderManagementErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ManagerStoreOrderManagementDomainError && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}
