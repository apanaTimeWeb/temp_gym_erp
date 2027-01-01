import { TrendingUp, Users, Zap } from 'lucide-react';

import { AuthRoleConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessRoleConstants';

import { AuthSessionConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessSessionConstants';

// RESPONSIBILITY: Owns static Login presentation configuration, role demo controls, asset references, and translation-key registries.

export const AuthLoginMutationMode = {
  CREDENTIALS: 'credentials',
  DEMO: 'demo',
} as const;

export const AuthLoginConstants = {
  ASSETS: {
    LOGO: '/gym-brand-icon.svg',
    HERO_IMAGE: '/gym-brand-icon.svg',
  },
  PASSWORD_MIN_LENGTH: AuthSessionConstants.PASSWORD_MIN_LENGTH,
  UNSAVED_CHANGES_WARNING: 'You have unsaved changes.',
  KEYBOARD_SHORTCUTS: { SUBMIT: 's' as const },
  HERO_STATS: [
    { value: '500+', labelKey: 'HERO_STATS.GYMS_MANAGED', icon: TrendingUp },
    { value: '2L+', labelKey: 'HERO_STATS.ACTIVE_MEMBERS', icon: Users },
    { value: '99.9%', labelKey: 'HERO_STATS.UPTIME_SLA', icon: Zap },
  ],
  HERO_FEATURE_KEYS: [
    'HERO_FEATURES.MEMBERS_PLANS',
    'HERO_FEATURES.ATTENDANCE_BIOMETRIC',
    'HERO_FEATURES.FINANCE_HR_PAYROLL',
    'HERO_FEATURES.WHATSAPP_EMAIL',
  ],
  DEMO_BUTTONS: [
    { role: AuthRoleConstants.SUPERADMIN, labelKey: 'DEMO.SUPERADMIN' },
    { role: AuthRoleConstants.ADMIN, labelKey: 'DEMO.ADMIN' },
    { role: AuthRoleConstants.MANAGER, labelKey: 'DEMO.MANAGER' },
    { role: AuthRoleConstants.TRAINER, labelKey: 'DEMO.TRAINER' },
  ],
} as const;


export const AuthLoginFormTranslationKeys = {
  EMAIL_INVALID: 'VALIDATION.EMAIL_INVALID',
  PASSWORD_MIN_LENGTH: 'VALIDATION.PASSWORD_MIN_LENGTH',
  ERROR_INVALID_REQUEST: 'ERRORS.INVALID_REQUEST',
  ERROR_INVALID_INPUT: 'ERRORS.INVALID_INPUT',
  ERROR_INVALID_CREDENTIALS: 'ERRORS.INVALID_CREDENTIALS',
  ERROR_ACCOUNT_INACTIVE: 'ERRORS.ACCOUNT_INACTIVE',
  ERROR_ACCOUNT_LOCKED: 'ERRORS.ACCOUNT_LOCKED',
  ERROR_RATE_LIMITED: 'ERRORS.RATE_LIMITED',
  ERROR_IDEMPOTENCY_REQUIRED: 'ERRORS.IDEMPOTENCY_REQUIRED',
  ERROR_IDEMPOTENCY_CONFLICT: 'ERRORS.IDEMPOTENCY_CONFLICT',
  ERROR_DEMO_DISABLED: 'ERRORS.DEMO_DISABLED',
  ERROR_DEMO_INVALID_ROLE: 'ERRORS.DEMO_INVALID_ROLE',
  ERROR_UPSTREAM_UNAVAILABLE: 'ERRORS.UPSTREAM_UNAVAILABLE',
  ERROR_UNAVAILABLE: 'ERRORS.UNAVAILABLE',
} as const;

