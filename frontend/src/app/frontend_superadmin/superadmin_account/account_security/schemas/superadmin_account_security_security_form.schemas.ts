import { z } from 'zod';

import {
  SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MAX_LENGTH,
  SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MIN_LENGTH,
} from '@/app/frontend_superadmin/superadmin_account/account_security/constants/superadmin_account_security.constants';

export const passwordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'ui.current_password_required')
      .max(SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MAX_LENGTH, 'validation.invalid'),
    newPassword: z
      .string()
      .min(SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MIN_LENGTH, 'ui.new_password_min_length')
      .max(SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MAX_LENGTH, 'validation.invalid')
      .refine(
        (value) =>
          /[a-z]/.test(value) &&
          /[A-Z]/.test(value) &&
          /\d/.test(value) &&
          /[^A-Za-z0-9]/.test(value),
        'ui.new_password_complexity',
      ),
    confirmPassword: z
      .string()
      .min(1, 'ui.confirm_password_required')
      .max(SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MAX_LENGTH, 'validation.invalid'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'ui.passwords_do_not_match',
    path: ['confirmPassword'],
  });
