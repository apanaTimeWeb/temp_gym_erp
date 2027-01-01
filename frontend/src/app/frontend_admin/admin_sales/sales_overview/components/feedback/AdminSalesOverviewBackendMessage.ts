// RESPONSIBILITY: Extracts an already-provided safe plain-text backend/application message without leaking internals.
// DATA FLOW: Unknown error → SafeError filter → safe string or null.
import { getSafeAdminSalesOverviewErrorMessage } from '@/app/frontend_admin/admin_sales/sales_overview/components/feedback/AdminSalesOverviewSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSalesOverviewErrorMessage(error);
}
