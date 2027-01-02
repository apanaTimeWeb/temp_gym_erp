// RESPONSIBILITY: Extracts an already-provided backend/application message without inventing user-facing copy.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/feedback/AdminNavigationLayoutBackendMessage.ts)

import { extractSafePaymentMethodErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  const safe = extractSafePaymentMethodErrorMessage(error, '');
  return safe || null;
}
