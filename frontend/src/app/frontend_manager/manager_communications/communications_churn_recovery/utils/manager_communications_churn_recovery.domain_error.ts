// RESPONSIBILITY: Classifies verified backend domain errors and maps unknown failures to safe localized fallbacks.
import { MANAGER_GENERIC_ERROR_MESSAGE } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGenericErrorMessage';

const CHURN_DOMAIN_ERROR_KIND = 'manager-churn-recovery-domain-error' as const;

export class ManagerCommunicationsChurnRecoveryDomainError extends Error {
  readonly kind = CHURN_DOMAIN_ERROR_KIND;

  constructor(safeBackendMessage: string) {
    const normalized = safeBackendMessage.trim();
    super(normalized || MANAGER_GENERIC_ERROR_MESSAGE);
    this.name = 'ManagerCommunicationsChurnRecoveryDomainError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Returns only explicitly classified backend/domain messages as plain text.
 * Never surfaces raw JS Error.message, stack traces, or transport internals.
 */
export function getManagerCommunicationsChurnRecoveryErrorMessage(
  error: unknown,
  fallbackMessage: string,
): string {
  if (error instanceof ManagerCommunicationsChurnRecoveryDomainError && error.message.trim()) {
    return error.message;
  }
  if (
    error &&
    typeof error === 'object' &&
    'kind' in error &&
    ((error as { kind: unknown }).kind === CHURN_DOMAIN_ERROR_KIND ||
      (error as { kind: unknown }).kind === 'manager-domain-error') &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string' &&
    (error as { message: string }).message.trim()
  ) {
    return (error as { message: string }).message;
  }
  const safeFallback = fallbackMessage.trim();
  return safeFallback || MANAGER_GENERIC_ERROR_MESSAGE;
}
