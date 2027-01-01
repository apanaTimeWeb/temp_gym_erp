// RESPONSIBILITY: Defines Zod validation rules with DTO maxLength bounds and localized message keys for Manager personal and password forms.
import { z } from 'zod';

export const PROFILE_NAME_MAX = 120;
export const PROFILE_PHONE_MAX = 32;
export const PROFILE_PASSWORD_MAX = 128;

export const managerProfileFormSchema = z.object({
  name: z.string().trim().min(2, 'VAL_NAME_MIN').max(PROFILE_NAME_MAX, 'VAL_NAME_MAX'),
  phone: z.string().trim().min(7, 'VAL_PHONE_MIN').max(PROFILE_PHONE_MAX, 'VAL_PHONE_MAX'),
});

export const managerPasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'VAL_CURRENT_PASSWORD_REQ').max(PROFILE_PASSWORD_MAX, 'VAL_PASSWORD_MAX'),
    newPassword: z.string().min(8, 'VAL_NEW_PASSWORD_MIN').max(PROFILE_PASSWORD_MAX, 'VAL_PASSWORD_MAX'),
    confirmPassword: z.string().min(1, 'VAL_CONFIRM_PASSWORD_REQ').max(PROFILE_PASSWORD_MAX, 'VAL_PASSWORD_MAX'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'VAL_PASSWORDS_MISMATCH',
  });
