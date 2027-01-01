// TypeScript domain contracts inferred from the canonical runtime schema where applicable.
import type { infer as ZodInfer } from 'zod';

import { SuperadminAccountProfileDataSchema } from '@/app/frontend_superadmin/superadmin_account/account_security/schemas/superadmin_account_security_types.schemas';

export type SuperadminAccountProfileData = ZodInfer<typeof SuperadminAccountProfileDataSchema>;

export interface UpdateSuperadminPasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface Toggle2FAPayload {
  enabled: boolean;
  password: string;
}
