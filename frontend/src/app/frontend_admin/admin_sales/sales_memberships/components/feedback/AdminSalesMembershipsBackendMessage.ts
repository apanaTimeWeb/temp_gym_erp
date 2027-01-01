// RESPONSIBILITY: Extracts an already-provided safe plain-text backend/application message without leaking internals.
// DATA FLOW: Unknown error → SafeError filter → safe string or null.
import { getSafeAdminSalesMembershipsErrorMessage } from '@/app/frontend_admin/admin_sales/sales_memberships/components/feedback/AdminSalesMembershipsSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSalesMembershipsErrorMessage(error);
}
