// RESPONSIBILITY: Safely extracts plain-text 4xx domain messages for usage analytics queries/mutations while hiding internals on 5xx, network, timeout, or unknown failures.
// DATA FLOW: error + fallback -> extractSafeUsageErrorMessage -> UI alert/toast.

import { StatusCodes } from 'http-status-codes';
import { AdminBillingUsageAnalyticsApiResponseError } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/utils/AdminBillingUsageAnalyticsApiResponse';

const UNSAFE_ERROR_PATTERN = /sql|trace|stack|exception|bearer\s|token|secret|password|credential|select\s+.+\s+from|syntaxerror|typeerror|referenceerror|<\/?[a-z]/i;

/** Returns a verified safe 4xx domain message in plain text, or the supplied fallback for everything else. */
export function extractSafeUsageErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof AdminBillingUsageAnalyticsApiResponseError)) {
    return fallback;
  }
  if (error.statusCode < StatusCodes.BAD_REQUEST || error.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  const message = error.message.trim();
  if (!message || message.length > 180 || UNSAFE_ERROR_PATTERN.test(message)) {
    return fallback;
  }
  return message;
}
