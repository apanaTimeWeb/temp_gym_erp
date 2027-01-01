import { delay, http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/trainer_members_directory_and_profile.url_config';
import { TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';
import { getTrainerMembersMockMembers, replaceTrainerMembersMockMembers } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/mocks/handlers/TrainerMembersDirectoryAndProfileMockState';
import { replayTrainerMockMutation } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/mocks/utils/TrainerMembersDirectoryAndProfileIdempotentMockResponse';
import { TrainerMembersMemberSchema } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/schemas/TrainerMembersDirectoryAndProfileDomainSchemas';
import { TrainerMembersBroadcastRequestSchema } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/schemas/TrainerMembersDirectoryAndProfileProfileDataSchemas';

/** Canonical mock transport envelope; keep feature DTO shape and verified status codes. */
const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  const defaultError = statusCode === StatusCodes.NOT_FOUND ? 'Not Found' : 'Bad Request';
  return HttpResponse.json({
    ...response,
    requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
    ...(!success ? {
      data: null,
      error: typeof response.error === 'string' ? response.error : defaultError,
      errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
      statusCode,
    } : {}),
  }, { ...init, status: success ? (init?.status ?? StatusCodes.OK) : statusCode });
};

const toValidationErrors = (issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>) =>
  issues.map((issue) => ({ field: issue.path.map(String).join('.') || 'payload', message: issue.message }));

const MOCK_DELAY_MS = 50;

export const TrainerMembersProfileMockHandlers = [
  http.get(`*${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.BROADCAST}`, async () => {
    await delay(MOCK_DELAY_MS);
    const members = getTrainerMembersMockMembers();
    const ptCount = members.filter((member) => Boolean(member.isPT)).length;
    const attentionCount = members.filter(
      (member) => member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.NEEDS_ATTENTION,
    ).length;
    return trainerMockJson({
      success: true,
      message: 'Broadcast summary fetched successfully',
      data: { totalCount: members.length, ptCount, attentionCount },
    });
  }),

  http.post(`*${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.BROADCAST}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const parsed = TrainerMembersBroadcastRequestSchema.safeParse(await request.json());
      if (!parsed.success) {
        return trainerMockJson(
          { success: false, message: 'Invalid broadcast payload.', error: 'Bad Request', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: toValidationErrors(parsed.error.issues), data: null },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      const members = getTrainerMembersMockMembers();
      const ptCount = members.filter((member) => Boolean(member.isPT)).length;
      const attentionCount = members.filter(
        (member) => member.progressStatus === TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS.NEEDS_ATTENTION,
      ).length;
      const recipientCount = parsed.data.audience === 'PT_ONLY'
        ? ptCount
        : parsed.data.audience === 'ATTENTION_ONLY'
          ? attentionCount
          : members.length;
      return trainerMockJson({
        success: true,
        message: `Broadcast delivered to ${recipientCount} trainee${recipientCount === 1 ? '' : 's'}`,
        data: {
          recipientCount,
          audience: parsed.data.audience,
          channel: parsed.data.channel,
          sentAt: new Date().toISOString(),
        },
      });
    });
  }),

  http.get(`*${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.DIET_PLANS}`, async () => {
    await delay(MOCK_DELAY_MS);
    const dietPlans = getTrainerMembersMockMembers()
      .map((member) => member.assignedDiet)
      .filter((plan): plan is NonNullable<typeof plan> => Boolean(plan));
    return trainerMockJson({
      success: true,
      message: 'Member diet plans fetched successfully',
      data: { dietPlans, total: dietPlans.length },
    });
  }),

  http.get(`*${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.WORKOUT_PLANS}`, async () => {
    await delay(MOCK_DELAY_MS);
    const workouts = [
      { id: 'WKT-01', name: 'Push Pull Legs (Hypertrophy)', level: 'Intermediate', duration: '60 mins', focus: 'Muscle Gain', days: 6 },
      { id: 'WKT-02', name: 'Full Body Conditioning', level: 'Beginner', duration: '45 mins', focus: 'Weight Loss', days: 3 },
    ];
    return trainerMockJson({
      success: true,
      message: 'Member workout plans fetched successfully',
      data: { workouts, total: workouts.length },
    });
  }),

  http.get('*/api/v1/trainer/trainer_members/:id/progress', async ({ params }) => {
    await delay(MOCK_DELAY_MS);
    const memberId = String(params.id ?? '');
    const member = getTrainerMembersMockMembers().find((candidate) => candidate.id === memberId);
    if (!member) {
      return trainerMockJson({ success: false, message: 'TrainerMembersMember not found' }, { status: StatusCodes.NOT_FOUND });
    }
    const entries = [
      {
        id: `prog-${memberId}-1`,
        memberId,
        date: '2026-08-01',
        weightKg: (member.weightKg ?? 70) + 1.5,
        heightCm: member.heightCm ?? 175,
        bmi: member.bmi ?? 22.9,
        bodyFatPercent: 20.5,
        muscleMassKg: 32.0,
        chestCm: 98,
        waistCm: 84,
      },
      {
        id: `prog-${memberId}-2`,
        memberId,
        date: '2026-09-01',
        weightKg: member.weightKg ?? 70,
        heightCm: member.heightCm ?? 175,
        bmi: member.bmi ?? 22.4,
        bodyFatPercent: 18.8,
        muscleMassKg: 32.8,
        chestCm: 99,
        waistCm: 81,
      },
    ];
    return trainerMockJson({ success: true, message: 'Member progress fetched successfully', data: entries });
  }),

  http.post('*/api/v1/trainer/trainer_members/:id/notes', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const members = getTrainerMembersMockMembers();
      const memberIndex = members.findIndex((member) => member.id === params.id);
      if (memberIndex === -1) return trainerMockJson({ success: false, message: 'TrainerMembersMember not found.' }, { status: StatusCodes.NOT_FOUND });
      const body = await request.json() as { text?: unknown };
      if (typeof body.text !== 'string' || body.text.trim().length === 0) {
        return trainerMockJson({ success: false, message: 'Note is required.', error: 'Bad Request', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'text', message: 'Note is required.' }] }, { status: StatusCodes.BAD_REQUEST });
      }
      const note = { id: `note-${Date.now()}`, text: body.text.trim(), date: new Date().toISOString() };
      const member = members[memberIndex]!;
      const nextMembers = [...members];
      nextMembers[memberIndex] = { ...member, trainerNotes: [...(member.trainerNotes ?? []), note] };
      replaceTrainerMembersMockMembers(nextMembers);
      return trainerMockJson({ success: true, message: 'Note saved.', data: nextMembers[memberIndex] });
    });
  }),

  http.get('*/api/v1/trainer/trainer_members/:id', async ({ params }) => {
    await delay(MOCK_DELAY_MS);
    const member = getTrainerMembersMockMembers().find((candidate) => candidate.id === params.id);
    if (!member) return trainerMockJson({ success: false, message: 'TrainerMembersMember not found' }, { status: StatusCodes.NOT_FOUND });
    return trainerMockJson({ success: true, message: 'TrainerMembersMember fetched successfully', data: member });
  }),

  http.patch('*/api/v1/trainer/trainer_members/:id', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const parsedBody = TrainerMembersMemberSchema.partial().safeParse(await request.json());
      if (!parsedBody.success) return trainerMockJson({ success: false, message: 'Invalid member payload.', error: 'Bad Request', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: toValidationErrors(parsedBody.error.issues), data: null }, { status: StatusCodes.BAD_REQUEST });
      const body = parsedBody.data;
      const members = getTrainerMembersMockMembers();
      const index = members.findIndex((member) => member.id === params.id);
      if (index === -1) return trainerMockJson({ success: false, message: 'TrainerMembersMember not found' }, { status: StatusCodes.NOT_FOUND });
      const existingMember = members[index]!;
      const nextMember = {
        ...existingMember,
        ...body,
        ...(body.assessment ? { assessment: { ...(existingMember.assessment || {}), ...body.assessment } } : {}),
      } as typeof existingMember;
      const nextMembers = [...members];
      nextMembers[index] = nextMember;
      replaceTrainerMembersMockMembers(nextMembers);
      return trainerMockJson({ success: true, message: 'TrainerMembersMember updated successfully', data: nextMember });
    });
  }),
];
