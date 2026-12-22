// TypeScript domain contracts inferred from the canonical runtime schema where applicable.
import type { infer as ZodInfer } from 'zod';

import { SuperadminAccountProfileDataSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_types.schemas';

export type SuperadminAccountProfileData = ZodInfer<typeof SuperadminAccountProfileDataSchema>;

export interface UpdateSuperadminAccountProfilePayload {
  name: string;
  phone: string;
  timezone?: string;
  language?: string;
}
