/** Boundary response schemas for Superadmin Affiliates Management endpoints. */
import { z } from 'zod';

import { AffiliateRecordSchema } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/schemas/superadmin_affiliates_management_types.schemas';

export const SuperadminAffiliatesListDataSchema = z.array(AffiliateRecordSchema);
export const SuperadminAffiliatesDeleteDataSchema = z.null();
