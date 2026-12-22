// RESPONSIBILITY: Extracts an already-provided safe plain-text backend/application message without leaking internals.
// DATA FLOW: Unknown error → SafeError filter → safe string or null.
import { getSafeAdminSalesMembershipReportErrorMessage } from '@/app/frontend_admin/admin_sales/sales_membership_report/components/feedback/AdminSalesMembershipReportSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSalesMembershipReportErrorMessage(error);
}
