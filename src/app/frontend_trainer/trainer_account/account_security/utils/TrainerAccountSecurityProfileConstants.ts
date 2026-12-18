import type { UseFormSetError } from 'react-hook-form';
import type { TrainerAccountSecurityTrainerPasswordFormValues } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountSecurityProfileTypes';

// RESPONSIBILITY: Centralized static UI configuration for Trainer Security.
// DATA FLOW: Security UI -> translation keys -> rendered labels; values remain domain identifiers.
export const TRAINER_ACCOUNT_SECURITY_VIEW_QUERY_PARAM = 'view' as const;
export const TRAINER_ACCOUNT_SECURITY_SCREEN_VIEWS = ['personal', 'security'] as const;

export const TRAINER_ACCOUNT_SECURITY_PROFILE_TABS = [
  { id: TRAINER_ACCOUNT_SECURITY_SCREEN_VIEWS[0], labelKey: 'TEXT_PERSONAL_INFO' },
  { id: TRAINER_ACCOUNT_SECURITY_SCREEN_VIEWS[1], labelKey: 'TEXT_SECURITY' },
] as const;

export const TRAINER_ACCOUNT_SECURITY_SPECIALIZATIONS = [
  { value: 'Strength & Conditioning', labelKey: 'TEXT_SPECIALIZATION_STRENGTH_CONDITIONING' },
  { value: 'Yoga & Flexibility', labelKey: 'TEXT_SPECIALIZATION_YOGA_FLEXIBILITY' },
  { value: 'HIIT & Cardio', labelKey: 'TEXT_SPECIALIZATION_HIIT_CARDIO' },
  { value: 'Bodybuilding', labelKey: 'TEXT_SPECIALIZATION_BODYBUILDING' },
  { value: 'CrossFit', labelKey: 'TEXT_SPECIALIZATION_CROSSFIT' },
  { value: 'Pilates', labelKey: 'TEXT_SPECIALIZATION_PILATES' },
  { value: 'Nutrition & Wellness', labelKey: 'TEXT_SPECIALIZATION_NUTRITION_WELLNESS' },
  { value: 'Sports Performance', labelKey: 'TEXT_SPECIALIZATION_SPORTS_PERFORMANCE' },
] as const;

export const TRAINER_ACCOUNT_SECURITY_TAB_IDS = TRAINER_ACCOUNT_SECURITY_SCREEN_VIEWS;

export const TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS = [
  { name: 'currentPassword' as const, labelKey: 'TEXT_CURRENT_PASSWORD', key: 'current' as const },
  { name: 'newPassword' as const, labelKey: 'TEXT_NEW_PASSWORD', key: 'next' as const },
  { name: 'confirmPassword' as const, labelKey: 'TEXT_CONFIRM_NEW_PASSWORD', key: 'confirm' as const },
] as const;

export type { TrainerAccountSecurityProfileTabId } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountAccountSecurityAuxiliaryTypes';

const VALID_PASSWORD_FIELDS = new Set<keyof TrainerAccountSecurityTrainerPasswordFormValues>([
  'currentPassword',
  'newPassword',
  'confirmPassword',
]);

/** Maps backend 400 validationErrors onto matching RHF password fields cleanly. */
export function applyTrainerAccountSecurityValidationErrors(
  response: unknown,
  setError: UseFormSetError<TrainerAccountSecurityTrainerPasswordFormValues>,
): void {
  if (!response || typeof response !== 'object' || !('validationErrors' in response)) return;
  const entries = (response as { validationErrors?: unknown }).validationErrors;
  if (!Array.isArray(entries)) return;
  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;
    const field = (item as { field?: unknown }).field;
    const message = (item as { message?: unknown }).message;
    if (
      typeof field === 'string' &&
      typeof message === 'string' &&
      VALID_PASSWORD_FIELDS.has(field as keyof TrainerAccountSecurityTrainerPasswordFormValues)
    ) {
      setError(field as keyof TrainerAccountSecurityTrainerPasswordFormValues, { message });
    }
  }
}
