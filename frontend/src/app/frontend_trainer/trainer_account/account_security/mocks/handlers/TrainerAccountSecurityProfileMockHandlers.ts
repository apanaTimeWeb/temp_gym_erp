import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse, delay } from 'msw';

import {
  replayTrainerMockMutation,
  resetTrainerMockMutationReplays,
} from '@/app/frontend_trainer/trainer_account/account_security/mocks/utils/TrainerAccountSecurityIdempotentMockResponse';
import { TRAINER_ACCOUNT_SECURITY_HTTP_STATUS_CODES } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileHttpStatusCodes';
import { TRAINER_ACCOUNT_SECURITY_MOCK_TRAINER_ACCOUNT_SECURITY } from '@/app/frontend_trainer/trainer_account/account_security/mocks/fixtures/TrainerAccountSecurityProfileMockData';
import { TRAINER_ACCOUNT_SECURITY_API } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';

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

const profileDB = { ...TRAINER_ACCOUNT_SECURITY_MOCK_TRAINER_ACCOUNT_SECURITY };

/** Resets idempotent replay state for deterministic isolated tests. */
export function resetTrainerAccountSecurityMockState(): void {
  resetTrainerMockMutationReplays();
}

export const TrainerAccountSecurityProfileMockHandlers = [
  http.get(`*${TRAINER_ACCOUNT_SECURITY_API.PROFILE}`, async () => {
    await delay(50);
    return trainerMockJson({ success: true, message: 'Profile loaded.', data: profileDB });
  }),
  http.patch(`*${TRAINER_ACCOUNT_SECURITY_API.PASSWORD}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(50);
      const body = await request.json() as { currentPassword?: unknown; newPassword?: unknown };
      if (
        typeof body.currentPassword !== 'string' ||
        body.currentPassword.length < 1 ||
        typeof body.newPassword !== 'string' ||
        body.newPassword.length < 8
      ) {
        return trainerMockJson({ success: false, message: 'Invalid password payload.', data: null }, { status: TRAINER_ACCOUNT_SECURITY_HTTP_STATUS_CODES.UNPROCESSABLE_ENTITY });
      }
      return trainerMockJson({ success: true, message: 'Password updated.', data: null });
    });
  }),
];
