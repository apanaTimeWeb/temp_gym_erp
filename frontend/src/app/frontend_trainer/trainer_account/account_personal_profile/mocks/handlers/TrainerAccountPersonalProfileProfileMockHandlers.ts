import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse, delay } from 'msw';

import { TrainerProfileFormSchema } from '@/app/frontend_trainer/trainer_account/account_personal_profile/schemas/TrainerAccountPersonalProfileProfileSchema';
import {
  replayTrainerMockMutation,
  resetTrainerMockMutationReplays,
} from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/utils/TrainerAccountPersonalProfileIdempotentMockResponse';
import { TRAINER_PROFILE_MOCK_TRAINER_PROFILE } from '@/app/frontend_trainer/trainer_account/account_personal_profile/mocks/fixtures/TrainerAccountPersonalProfileProfileMockData';
import { TRAINER_ACCOUNT_PERSONAL_PROFILE_API } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';

/** Retains verified DTOs while supplying canonical response-envelope metadata in isolated MSW mocks. */
const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  return HttpResponse.json({
    ...response,
    requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
    ...(!success ? {
      data: null,
      error: typeof response.error === 'string' ? response.error : `HTTP_${statusCode}`,
      errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
      statusCode,
    } : {}),
  }, { ...init, status: success ? init?.status : statusCode });
};

const PROFILE_ENDPOINT = `*${TRAINER_ACCOUNT_PERSONAL_PROFILE_API.PROFILE}`;
let profileDB = structuredClone(TRAINER_PROFILE_MOCK_TRAINER_PROFILE);

export function resetTrainerProfileMockDB(): void {
  profileDB = structuredClone(TRAINER_PROFILE_MOCK_TRAINER_PROFILE);
  resetTrainerMockMutationReplays();
}

export const TrainerProfileMockHandlers = [
  http.get(PROFILE_ENDPOINT, async () => {
    await delay(50);
    return trainerMockJson({ success: true, message: 'Profile loaded.', data: profileDB });
  }),
  http.patch(PROFILE_ENDPOINT, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(50);
      const parsed = TrainerProfileFormSchema.partial().strict().safeParse(await request.json());
      if (!parsed.success) {
        const validationErrors = parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        }));
        return trainerMockJson(
          {
            success: false,
            message: 'Invalid profile fields.',
            data: null,
            error: 'VALIDATION_ERROR',
            errorCode: 'VALIDATION.DTO.FAILED',
            validationErrors,
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      profileDB = {
        ...profileDB,
        ...parsed.data,
        bankDetails: {
          ...profileDB.bankDetails,
          ...(parsed.data.bankName !== undefined ? { bankName: parsed.data.bankName } : {}),
          ...(parsed.data.accountNumber !== undefined ? { accountNumber: parsed.data.accountNumber } : {}),
          ...(parsed.data.ifscCode !== undefined ? { ifscCode: parsed.data.ifscCode } : {}),
          ...(parsed.data.accountHolderName !== undefined ? { accountHolderName: parsed.data.accountHolderName } : {}),
          ...(parsed.data.upiId !== undefined ? { upiId: parsed.data.upiId } : {}),
        },
      };
      return trainerMockJson({ success: true, message: 'Profile updated.', data: profileDB });
    });
  }),

];
