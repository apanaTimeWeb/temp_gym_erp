// RESPONSIBILITY: Defines affiliate domain, filter, and form contracts for the Superadmin Affiliates Management sub-module.
import type { infer as ZodInfer } from 'zod';

import { SUPERADMIN_AFFILIATE_STATUS_FILTERS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management_filter.constants';
import {
  AffiliateRecordSchema,
  AffiliateSchema,
  AffiliateStatusSchema,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/schemas/superadmin_affiliates_management_types.schemas';

export type AffiliateStatus = ZodInfer<typeof AffiliateStatusSchema>;
export type AffiliateStatusFilter = (typeof SUPERADMIN_AFFILIATE_STATUS_FILTERS)[number];
export type Affiliate = ZodInfer<typeof AffiliateRecordSchema>;
export type AffiliateFormData = ZodInfer<typeof AffiliateSchema>;
