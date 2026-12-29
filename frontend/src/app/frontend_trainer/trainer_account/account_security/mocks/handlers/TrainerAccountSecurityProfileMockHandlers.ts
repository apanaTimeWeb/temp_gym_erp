import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';

import { TRAINER_ACCOUNT_SECURITY_API } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import { TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE } from '@/app/frontend_trainer/trainer_account/account_security/mocks/fixtures/TrainerAccountSecurityProfileMockData';
import {
  replayTrainerMockMutation,
  resetTrainerMockMutationReplays,
} from '@/app/frontend_trainer/trainer_account/account_security/mocks/utils/TrainerAccountSecurityIdempotentMockResponse';

/** Retains verified DTOs while supplying canonical response-envelope metadata in isolated MSW mocks. */
const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) {
    return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  }
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  return HttpResponse.json(
    {
      ...response,
      requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
      ...(!success
        ? {
            data: null,
            error: typeof response.error === 'string' ? response.error : `HTTP_${statusCode}`,
            errorCode:
              typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
            statusCode,
          }
        : {}),
    },
    { ...init, status: success ? init?.status : statusCode },
  );
};

let postureDB = structuredClone(TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE);

/** Resets posture fixture and idempotent replay state for deterministic isolated tests. */
export function resetTrainerAccountSecurityMockState(): void {
  postureDB = structuredClone(TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE);
  resetTrainerMockMutationReplays();
}

export const TrainerAccountSecurityProfileMockHandlers = [
  http.get(`*${TRAINER_ACCOUNT_SECURITY_API.SECURITY}`, async () => {
    await delay(50);
    return trainerMockJson({ success: true, message: 'Security posture loaded.', data: postureDB });
  }),
  http.patch(`*${TRAINER_ACCOUNT_SECURITY_API.PASSWORD}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(50);
      const body = (await request.json()) as { currentPassword?: unknown; newPassword?: unknown };
      const validationErrors: { field: string; message: string }[] = [];
      if (typeof body.currentPassword !== 'string' || body.currentPassword.length < 1 || body.currentPassword.length > 128) {
        validationErrors.push({ field: 'currentPassword', message: 'currentPassword must be 1 to 128 characters' });
      }
      if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || body.newPassword.length > 128) {
        validationErrors.push({ field: 'newPassword', message: 'newPassword must be 8 to 128 characters' });
      }
      if (validationErrors.length > 0) {
        return trainerMockJson(
          {
            success: false,
            message: 'Invalid password payload.',
            data: null,
            error: 'VALIDATION_ERROR',
            errorCode: 'VALIDATION.DTO.FAILED',
            validationErrors,
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      if (body.currentPassword === body.newPassword) {
        return trainerMockJson(
          {
            success: false,
            message: 'New password must be different from your current password.',
            data: null,
            error: 'VALIDATION_ERROR',
            errorCode: 'TRAINER_SECURITY.PASSWORD.UNCHANGED',
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      postureDB = { ...postureDB, passwordLastUpdatedAt: new Date().toISOString() };
      return trainerMockJson({ success: true, message: 'Password updated.', data: null });
    });
  }),
];
