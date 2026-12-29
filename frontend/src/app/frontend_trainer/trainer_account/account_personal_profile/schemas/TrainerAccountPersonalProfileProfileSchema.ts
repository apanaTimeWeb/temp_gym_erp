import { z } from 'zod';

const PHONE_FORMAT_PATTERN = /^\+?[\d\s-]+$/;
const IFSC_FORMAT_PATTERN = /^[A-Za-z0-9]{4,20}$/;
const PHONE_MIN_DIGITS = 7;
const PHONE_MAX_STORED = 20;

function normalizePhoneForLengthCheck(raw: string): string {
  const hasPlus = raw.startsWith('+');
  const digits = raw.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export const TrainerProfileFormSchema = z.object({
  name: z.string().trim().min(1, 'ERR_FULL_NAME_REQUIRED').max(120, 'ERR_FULL_NAME_TOO_LONG'),
  phone: z
    .string()
    .trim()
    .max(30, 'ERR_PHONE_TOO_LONG')
    .refine((value) => !value || PHONE_FORMAT_PATTERN.test(value), 'ERR_PHONE_INVALID')
    .refine(
      (value) => !value || normalizePhoneForLengthCheck(value).replace(/\D/g, '').length >= PHONE_MIN_DIGITS,
      'ERR_PHONE_INVALID',
    )
    .refine(
      (value) => !value || normalizePhoneForLengthCheck(value).length <= PHONE_MAX_STORED,
      'ERR_PHONE_TOO_LONG',
    ),
  specialization: z.array(z.string().trim()).max(10, 'ERR_SPECIALIZATIONS_LIMIT'),
  bio: z.string().trim().max(500, 'ERR_BIO_TOO_LONG').optional(),
  experienceYears: z
    .number()
    .int('ERR_EXPERIENCE_RANGE')
    .min(0, 'ERR_EXPERIENCE_RANGE')
    .max(50, 'ERR_EXPERIENCE_RANGE')
    .optional(),
  bankName: z.string().trim().max(100, 'ERR_BANK_NAME_TOO_LONG').optional(),
  accountNumber: z.string().trim().max(30, 'ERR_ACCOUNT_NUMBER_TOO_LONG').optional(),
  ifscCode: z
    .string()
    .trim()
    .max(20, 'ERR_IFSC_TOO_LONG')
    .refine((value) => !value || IFSC_FORMAT_PATTERN.test(value), 'ERR_IFSC_INVALID')
    .optional(),
  accountHolderName: z.string().trim().max(100, 'ERR_ACCOUNT_HOLDER_TOO_LONG').optional(),
  upiId: z.string().trim().max(100, 'ERR_UPI_TOO_LONG').optional(),
});
