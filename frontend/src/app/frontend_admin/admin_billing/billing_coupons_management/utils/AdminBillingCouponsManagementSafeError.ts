// RESPONSIBILITY: Safely extracts plain-text 4xx domain messages for coupon mutations while hiding internals on 5xx, network, timeout, or unknown failures.
// DATA FLOW: mutation error + localized fallback -> extractSafeCouponErrorMessage -> toast UI.

import { StatusCodes } from 'http-status-codes';
import { AdminBillingCouponsManagementApiResponseError } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementApiResponse';

const UNSAFE_ERROR_PATTERN = /sql|trace|stack|exception|bearer\s|token|secret|password|credential|select\s+.+\s+from|syntaxerror|typeerror|referenceerror|<\/?[a-z]/i;

/** Returns a verified safe 4xx domain message in plain text, or the localized fallback for everything else. */
export function extractSafeCouponErrorMessage(error: unknown, localizedFallback: string): string {
  if (!(error instanceof AdminBillingCouponsManagementApiResponseError)) {
    return localizedFallback;
  }
  if (error.statusCode < StatusCodes.BAD_REQUEST || error.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return localizedFallback;
  }
  const message = error.message.trim();
  if (!message || message.length > 180 || UNSAFE_ERROR_PATTERN.test(message)) {
    return localizedFallback;
  }
  return message;
}
