// RESPONSIBILITY: Extracts an already-provided safe plain-text backend/application message without leaking internals.
// DATA FLOW: Unknown error → SafeError filter → safe string or null.
import { getSafeAdminSalesPendingPaymentsErrorMessage } from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/feedback/AdminSalesPendingPaymentsSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSalesPendingPaymentsErrorMessage(error);
}
