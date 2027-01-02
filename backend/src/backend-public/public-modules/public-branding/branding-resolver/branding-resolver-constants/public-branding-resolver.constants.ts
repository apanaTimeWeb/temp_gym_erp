// RESPONSIBILITY: Declares local constants, defaults, and i18n keys for public-branding/branding-resolver (Rule 107).
// FLOW: Shared strictly within branding-resolver sub-module.

import type { PublicBrandingPayload } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-types/public-branding-resolver.types';

export const PUBLIC_BRANDING_DEFAULTS = {
  GYM_NAME: 'Smart Gym 360',
  PRIMARY_COLOR: '#F5B841',
  HOST_MIN_LEN: 3,
  HOST_MAX_LEN: 253,
} as const;

export const DEFAULT_PUBLIC_BRANDING: PublicBrandingPayload = {
  isCustomDomain: false,
  gymId: null,
  gymName: PUBLIC_BRANDING_DEFAULTS.GYM_NAME,
  domain: null,
  logoUrl: null,
  primaryColor: PUBLIC_BRANDING_DEFAULTS.PRIMARY_COLOR,
};

export const PUBLIC_BRANDING_I18N_KEYS = {
  DEFAULT_RETURNED: 'public-branding-resolver.messages.defaultReturned',
  CUSTOM_RESOLVED: 'public-branding-resolver.messages.customResolved',
} as const;

export const PUBLIC_BRANDING_MESSAGES = {
  DEFAULT_RETURNED: 'Default platform branding returned.',
  CUSTOM_RESOLVED: 'Custom domain branding resolved.',
} as const;
