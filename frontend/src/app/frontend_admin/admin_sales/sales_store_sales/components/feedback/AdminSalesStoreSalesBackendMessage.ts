// RESPONSIBILITY: Extracts an already-provided safe plain-text backend/application message without leaking internals.
// DATA FLOW: Unknown error → SafeError filter → safe string or null.
import { getSafeAdminSalesStoreSalesErrorMessage } from '@/app/frontend_admin/admin_sales/sales_store_sales/components/feedback/AdminSalesStoreSalesSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSalesStoreSalesErrorMessage(error);
}
