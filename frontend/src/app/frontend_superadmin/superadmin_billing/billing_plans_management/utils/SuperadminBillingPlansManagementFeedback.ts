import { sanitizeSuperadminBillingPlansMessage } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/utils/SuperadminBillingPlansManagementFormApiErrors';

/** Surfaces verified domain feedback while hiding 5xx and infrastructure exception details. */
export function resolveSuperadminBillingPlansManagementFeedback(error: unknown, fallback: string): string {
  if (error instanceof Error && error.name.endsWith('FormApiError')) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    return sanitizeSuperadminBillingPlansMessage(error.message, statusCode, fallback);
  }
  return fallback;
}

/** Resolves Zod schema translation keys into localized plan validation strings. */
export function resolveSuperadminPlanValidationMessage(
  t: (key: string) => string,
  message?: string,
): string {
  switch (message) {
    case 'validation.planNameRequired':
      return t('validation.planNameRequired');
    case 'validation.featureRequired':
      return t('validation.featureRequired');
    case 'validation.oneFeatureRequired':
      return t('validation.oneFeatureRequired');
    case 'validation.nonNegative':
      return t('validation.nonNegative');
    case 'validation.positiveInteger':
      return t('validation.positiveInteger');
    default:
      return t('validation.finiteNumber');
  }
}

export const SUPERADMIN_PLAN_CURRENCY_OPTIONS = [
  { value: 'INR', labelKey: 'ui.currency_inr' },
  { value: 'USD', labelKey: 'ui.currency_usd' },
  { value: 'AED', labelKey: 'ui.currency_aed' },
  { value: 'EUR', labelKey: 'ui.currency_eur' },
  { value: 'SGD', labelKey: 'ui.currency_sgd' },
] as const;
