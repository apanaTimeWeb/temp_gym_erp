// RESPONSIBILITY: Form value contract for the Superadmin profile personal-details form.
import type { infer as ZodInfer } from 'zod';

import type { personalSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_personal_form.schemas';
import type { SuperadminAccountProfileData } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';

export type SuperadminAccountProfilePersonalFormValues = ZodInfer<typeof personalSchema>;

export interface SuperadminAccountProfilePersonalFormProps {
  profile: SuperadminAccountProfileData;
  isSaving: boolean;
  onSave: (values: SuperadminAccountProfilePersonalFormValues) => Promise<void>;
}
