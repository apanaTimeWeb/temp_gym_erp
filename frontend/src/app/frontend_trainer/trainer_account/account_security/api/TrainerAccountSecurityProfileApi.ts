// RESPONSIBILITY: API client for Trainer Account Security with canonical 1:1 backend response validation.
// DATA FLOW: HTTP response → Zod envelope/schema → useTrainerAccountSecurityProfileLogic → security UI.
import { apiFetch } from '@/lib/api';

import { TRAINER_ACCOUNT_SECURITY_API } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import {
  TrainerAccountSecurityPostureSchema,
  TrainerAccountSecurityTrainerPasswordResponseSchema,
} from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityProfileApiSchema';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityTrainerInfrastructureApiResponseSchema';

import type { TrainerAccountSecurityUpdatePasswordPayload } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountSecurityProfileTypes';

export const TrainerAccountSecurityApi = {
  fetchSecurityPosture: async () => {
    const raw = await apiFetch<unknown>(TRAINER_ACCOUNT_SECURITY_API.SECURITY);
    return TrainerInfrastructureApiResponseSchema(TrainerAccountSecurityPostureSchema).parse(raw);
  },
  updatePassword: async (body: TrainerAccountSecurityUpdatePasswordPayload, idempotencyKey: string) => {
    const raw = await apiFetch<unknown>(TRAINER_ACCOUNT_SECURITY_API.PASSWORD, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return TrainerAccountSecurityTrainerPasswordResponseSchema.parse(raw);
  },
};
