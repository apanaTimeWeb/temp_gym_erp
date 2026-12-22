import type { UseFormSetError } from 'react-hook-form';
import type { TrainerProfileData, TrainerProfileFormValues } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';
export const TRAINER_PROFILE_VIEW_QUERY_PARAM = 'view' as const;
export const TRAINER_PROFILE_SCREEN_VIEWS = ['personal', 'security'] as const;

export const TRAINER_PROFILE_PROFILE_TABS = [
  { id: TRAINER_PROFILE_SCREEN_VIEWS[0], labelKey: 'TEXT_PERSONAL_INFO' },
  { id: TRAINER_PROFILE_SCREEN_VIEWS[1], labelKey: 'TEXT_SECURITY' },
] as const;

export const TRAINER_PROFILE_SPECIALIZATIONS = [
  { value: 'Strength & Conditioning', labelKey: 'TEXT_SPECIALIZATION_STRENGTH_CONDITIONING' },
  { value: 'Yoga & Flexibility', labelKey: 'TEXT_SPECIALIZATION_YOGA_FLEXIBILITY' },
  { value: 'HIIT & Cardio', labelKey: 'TEXT_SPECIALIZATION_HIIT_CARDIO' },
  { value: 'Bodybuilding', labelKey: 'TEXT_SPECIALIZATION_BODYBUILDING' },
  { value: 'CrossFit', labelKey: 'TEXT_SPECIALIZATION_CROSSFIT' },
  { value: 'Pilates', labelKey: 'TEXT_SPECIALIZATION_PILATES' },
  { value: 'Nutrition & Wellness', labelKey: 'TEXT_SPECIALIZATION_NUTRITION_WELLNESS' },
  { value: 'Sports Performance', labelKey: 'TEXT_SPECIALIZATION_SPORTS_PERFORMANCE' },
] as const;

export const TRAINER_PROFILE_TAB_IDS = TRAINER_PROFILE_SCREEN_VIEWS;

export type { TrainerProfileProfileTabId } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountAccountPersonalProfileAuxiliaryTypes';

const VALID_PROFILE_FORM_FIELDS = new Set<keyof TrainerProfileFormValues>([
  'name',
  'phone',
  'specialization',
  'bio',
  'experienceYears',
  'bankName',
  'accountNumber',
  'ifscCode',
  'accountHolderName',
  'upiId',
]);

/** Maps server profile payload into normalized RHF form values. */
export function toTrainerProfileFormValues(data: TrainerProfileData): TrainerProfileFormValues {
  const bank = data.bankDetails;
  return {
    name: data.name,
    phone: data.phone,
    specialization: data.specialization,
    bio: data.bio ?? '',
    experienceYears: data.experienceYears,
    bankName: data.bankName ?? bank?.bankName ?? '',
    accountNumber: data.accountNumber ?? bank?.accountNumber ?? '',
    ifscCode: data.ifscCode ?? bank?.ifscCode ?? '',
    accountHolderName: data.accountHolderName ?? bank?.accountHolderName ?? '',
    upiId: data.upiId ?? bank?.upiId ?? '',
  };
}

/** Maps backend 400 validationErrors onto matching RHF fields cleanly. */
export function applyTrainerProfileValidationErrors(
  response: unknown,
  setError: UseFormSetError<TrainerProfileFormValues>,
): void {
  if (!response || typeof response !== 'object' || !('validationErrors' in response)) return;
  const entries = (response as { validationErrors?: unknown }).validationErrors;
  if (!Array.isArray(entries)) return;
  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;
    const field = (item as { field?: unknown }).field;
    const message = (item as { message?: unknown }).message;
    if (typeof field === 'string' && typeof message === 'string' && VALID_PROFILE_FORM_FIELDS.has(field as keyof TrainerProfileFormValues)) {
      setError(field as keyof TrainerProfileFormValues, { message });
    }
  }
}
