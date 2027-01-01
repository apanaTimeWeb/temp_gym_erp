// RESPONSIBILITY: Safe plain-text error extraction and deduplicated sonner toast helper for store_point_of_sale.
import { toast } from 'sonner';

import { ManagerStorePointOfSaleDomainError } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleDomainError';

/** @description Extracts a user-safe message without leaking transport or runtime error stacks. */
export function getManagerStorePointOfSaleErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ManagerStorePointOfSaleDomainError && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

/** @description Shows a deduplicated safe error toast via sonner. */
export function showManagerStorePointOfSaleErrorToast(error: unknown, toastId: string, fallback: string): void {
  toast.error(getManagerStorePointOfSaleErrorMessage(error, fallback), { id: toastId });
}
