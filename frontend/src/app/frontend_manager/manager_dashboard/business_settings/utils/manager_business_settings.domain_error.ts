// RESPONSIBILITY: Classifies verified backend domain errors and maps unknown failures to safe localized fallbacks.
import type { ValidationErrorItem } from '@/lib/api';
import { MANAGER_GENERIC_ERROR_MESSAGE } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGenericErrorMessage';

const SETTINGS_DOMAIN_ERROR_KIND = 'manager-settings-domain-error' as const;

export class ManagerBusinessSettingsDomainError extends Error {
  readonly kind = SETTINGS_DOMAIN_ERROR_KIND;
  readonly validationErrors?: ValidationErrorItem[];

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    const normalized = safeBackendMessage.trim();
    super(normalized || MANAGER_GENERIC_ERROR_MESSAGE);
    this.name = 'ManagerBusinessSettingsDomainError';
    this.validationErrors = validationErrors;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Returns only explicitly classified backend/domain messages as plain text; never leaks raw JS error messages. */
export function getManagerBusinessSettingsErrorMessage(
  error: unknown,
  fallbackMessage: string,
): string {
  if (error instanceof ManagerBusinessSettingsDomainError && error.message.trim()) {
    return error.message;
  }
  if (
    error &&
    typeof error === 'object' &&
    'kind' in error &&
    ((error as { kind: unknown }).kind === SETTINGS_DOMAIN_ERROR_KIND ||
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
