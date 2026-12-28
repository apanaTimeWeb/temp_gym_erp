// RESPONSIBILITY: Centralizes local constants, events, error codes, message keys, and validation bounds for trainer personal profile (Rules 5, 50, 64, 95, 107).
// FLOW: DTOs, Exceptions, Mappers, Services, Repositories -> TRAINER_PERSONAL_PROFILE_* constants.

/** Locally emitted durable domain event constants (Rule 0A.2 #7 & Rule 50; host-aggregated in EVENT_REGISTRY.TRAINER). */
export const TRAINER_PERSONAL_PROFILE_EVENTS = {
  PROFILE_UPDATED: 'TRAINER_PROFILE.ACCOUNT.UPDATED',
} as const;

/** Canonical error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_PERSONAL_PROFILE_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_PROFILE.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'TRAINER_PROFILE.ACCOUNT.NOT_FOUND',
  INVALID_PHONE: 'TRAINER_PROFILE.ACCOUNT.INVALID_PHONE',
  INVALID_PHOTO_URL: 'TRAINER_PROFILE.ACCOUNT.INVALID_PHOTO_URL',
  INVALID_IFSC: 'TRAINER_PROFILE.ACCOUNT.INVALID_IFSC',
  INVALID_EXPERIENCE: 'TRAINER_PROFILE.ACCOUNT.INVALID_EXPERIENCE',
  SPECIALIZATION_LIMIT: 'TRAINER_PROFILE.ACCOUNT.SPECIALIZATION_LIMIT',
  PERSISTENCE_FAILED: 'TRAINER_PROFILE.ACCOUNT.PERSISTENCE_FAILED',
} as const;

/** Module-scoped i18n message and error keys resolving from personal-profile-locales/{en,hi}/ (Rule 107). */
export const TRAINER_PERSONAL_PROFILE_I18N_KEYS = {
  PROFILE_LOADED: 'messages.trainer_account_personal_profile.loaded',
  PROFILE_UPDATED: 'messages.trainer_account_personal_profile.updated',
  ERR_UNAUTHENTICATED: 'errors.trainer_account_personal_profile.unauthenticated',
  ERR_NOT_FOUND: 'errors.trainer_account_personal_profile.notFound',
  ERR_INVALID_PHONE: 'errors.trainer_account_personal_profile.invalidPhone',
  ERR_INVALID_PHOTO_URL: 'errors.trainer_account_personal_profile.invalidPhotoUrl',
  ERR_INVALID_IFSC: 'errors.trainer_account_personal_profile.invalidIfsc',
  ERR_INVALID_EXPERIENCE: 'errors.trainer_account_personal_profile.invalidExperience',
  ERR_SPECIALIZATION_LIMIT: 'errors.trainer_account_personal_profile.specializationLimit',
  ERR_PERSISTENCE_FAILED: 'errors.trainer_account_personal_profile.persistenceFailed',
} as const;

/** Validation limits matching frontend TrainerProfileFormSchema 1:1 (Rule 3 & Rule 67). */
export const TRAINER_PERSONAL_PROFILE_LIMITS = {
  NAME_MIN: 1,
  NAME_MAX: 120,
  PHONE_MIN_DIGITS: 7,
  PHONE_MAX_STORED: 20,
  PHONE_MAX_INPUT: 30,
  SPECIALIZATION_MAX_ITEMS: 10,
  SPECIALIZATION_ITEM_MAX: 80,
  BIO_MAX: 500,
  EXPERIENCE_MIN: 0,
  EXPERIENCE_MAX: 50,
  BANK_NAME_MAX: 100,
  ACCOUNT_NUMBER_MAX: 30,
  IFSC_MAX: 20,
  ACCOUNT_HOLDER_MAX: 100,
  UPI_MAX: 100,
  PHOTO_URL_MAX: 512,
  EMERGENCY_RELATION_MAX: 60,
} as const;

/** Validation regex patterns aligned with frontend schema & safe persistence rules (Rule 46). */
export const TRAINER_PERSONAL_PROFILE_PATTERNS = {
  PHONE_INPUT: /^\+?[\d\s-]+$/,
  IFSC_FORMAT: /^[A-Z0-9]{4,20}$/,
  MASKED_INDICATOR: /\*/,
} as const;

/** Safe default messages returned alongside i18n keys. */
export const TRAINER_PERSONAL_PROFILE_DEFAULTS = {
  LOADED_MESSAGE: 'Trainer profile loaded successfully.',
  UPDATED_MESSAGE: 'Trainer profile updated successfully.',
  DEFAULT_AVATAR_INITIAL: 'T',
  TABLE_NAME: 'trainer_profiles',
  STAFF_TABLE_NAME: 'staff',
} as const;
