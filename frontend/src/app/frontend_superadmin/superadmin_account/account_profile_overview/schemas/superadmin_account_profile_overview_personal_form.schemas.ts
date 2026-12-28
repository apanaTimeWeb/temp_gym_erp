import { z } from 'zod';

import { TIMEZONE_OPTIONS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/constants/superadmin_account_profile_overview.constants';

const formattedPhonePattern = /^[+().\s\-\d]+$/;

export const personalSchema = z.object({
  name: z.string().trim().min(2, 'ui.profile_name_min_length').max(120, 'ui.profile_name_max_length'),
  phone: z
    .string()
    .trim()
    .max(24, 'ui.profile_phone_invalid')
    .refine(
      (value) =>
        formattedPhonePattern.test(value) &&
        value.replace(/\D/g, '').length >= 10 &&
        value.replace(/\D/g, '').length <= 15,
      'ui.profile_phone_invalid',
    ),
  timezone: z.enum(TIMEZONE_OPTIONS).optional(),
  language: z.enum(['en', 'hi']).optional(),
});
