/** Domain entity and form validation schemas for Superadmin Affiliates Management. */
import { z } from 'zod';

export const AffiliateStatusSchema = z.enum(['ACTIVE', 'INACTIVE']);

export const AffiliateRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  referralCode: z.string(),
  totalReferred: z.number(),
  commissionEarned: z.number(),
  currency: z.string(),
  commissionRate: z.number().optional(),
  pendingPayout: z.number().optional(),
  bankDetails: z.string().optional(),
  status: AffiliateStatusSchema,
  joinedAt: z.string(),
  referralCount: z.number().optional(),
  conversionRate: z.number().optional(),
});

export const AffiliateSchema = z.object({
  name: z.string().trim().min(2, 'ui.validation_name_min_2').max(80, 'ui.validation_name_max_80'),
  email: z.string().trim().min(1, 'ui.validation_email_required').email('ui.validation_email_invalid'),
  referralCode: z
    .string()
    .trim()
    .min(4, 'ui.validation_referral_code_min_4')
    .max(16, 'ui.validation_referral_code_max_16')
    .regex(/^[A-Za-z0-9]+$/, 'ui.validation_referral_code_alphanumeric'),
  currency: z.string().optional(),
  commissionRate: z.number().min(0, 'validation.nonNegative').max(100, 'validation.invalid').optional(),
  payoutDetails: z.string().trim().max(200, 'ui.validation_payout_details_max').optional(),
  bankDetails: z.record(z.string(), z.unknown()).nullable().optional(),
});
