import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { TRAINER_COACHING_EXERCISE_MANAGEMENT_API } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/trainer_coaching_exercise_management.url_config';
import { TRAINER_EXERCISE_MOCK_FIXTURE } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/mocks/fixtures/TrainerCoachingExerciseManagementMockData';
import {
  replayTrainerMockMutation,
  resetTrainerMockMutationReplays,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/mocks/utils/TrainerCoachingExerciseManagementIdempotentMockResponse';
import {
  TrainerWorkoutCreateExerciseSchema,
  TrainerWorkoutExerciseSchema,
  TrainerWorkoutUpdateExerciseSchema,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/schemas/TrainerCoachingExerciseManagementDomainSchemas';
import type {
  TrainerWorkoutCreateExerciseDto,
  TrainerWorkoutExercise,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementTypes';

/** Retains verified DTOs while supplying canonical response-envelope metadata in isolated MSW mocks. */
const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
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
            error: typeof response.error === 'string' ? response.error : (typeof response.message === 'string' ? response.message : 'Mock error'),
            errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
            statusCode,
          }
        : {}),
    },
    { ...init, status: success ? init?.status : statusCode },
  );
};

let records = TRAINER_EXERCISE_MOCK_FIXTURE.map((row) => ({ ...row }));
let nextId = 0;

export function resetTrainerCoachingExerciseManagementMocks() {
  records = TRAINER_EXERCISE_MOCK_FIXTURE.map((row) => ({ ...row }));
  nextId = 0;
  resetTrainerMockMutationReplays();
}

/** Maps the exercise update DTO onto the stored domain shape without dropping the primary muscle edit. */
export function mapTrainerWorkoutExerciseUpdate(
  existing: TrainerWorkoutExercise,
  update: Partial<TrainerWorkoutCreateExerciseDto>,
) {
  const { muscle, ...domainFields } = update;
  return TrainerWorkoutExerciseSchema.parse({
    ...existing,
    ...domainFields,
    ...(muscle ? { category: domainFields.category ?? muscle, muscleGroup: [muscle] } : {}),
  });
}

export const trainerCoachingExerciseManagementMockHandlers = [
  http.get(`*${TRAINER_COACHING_EXERCISE_MANAGEMENT_API.EXERCISES}`, ({ request }) => {
    const qs = new URL(request.url).searchParams;
    const search = (qs.get('search') ?? '').toLowerCase();
    const category = qs.get('category') ?? 'All';
    const page = Number(qs.get('page') ?? '1');
    const limit = Number(qs.get('limit') ?? '10');
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return trainerMockJson({ success: false, message: 'Invalid pagination values.', data: null }, { status: StatusCodes.BAD_REQUEST });
    }
    const sortBy = qs.get('sortBy') ?? 'name';
    const direction = qs.get('sortDirection') === 'desc' ? -1 : 1;
    const filtered = records.filter(
      (x) =>
        (!search || x.name.toLowerCase().includes(search) || (x.category ?? '').toLowerCase().includes(search)) &&
        (category === 'All' || x.category === category || x.difficulty === category),
    );
    const ordered = [...filtered].sort(
      (a, b) => String(a[sortBy as keyof typeof a] ?? a.name).localeCompare(String(b[sortBy as keyof typeof b] ?? b.name)) * direction,
    );
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    return trainerMockJson({
      success: true,
      message: 'Exercises fetched successfully',
      data: { exercises: ordered.slice((page - 1) * limit, page * limit), total, page, limit, sortBy, sortDirection: direction === -1 ? 'desc' : 'asc' },
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: totalPages > 0 && page < totalPages,
        hasPrevPage: totalPages > 0 && page > 1,
      },
    });
  }),

  http.post(`*${TRAINER_COACHING_EXERCISE_MANAGEMENT_API.EXERCISES}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      const parsed = TrainerWorkoutCreateExerciseSchema.safeParse(await request.json());
      if (!parsed.success) {
        return trainerMockJson(
          {
            success: false,
            message: 'Validation failed.',
            data: null,
            error: 'Bad Request',
            errorCode: 'VALIDATION.DTO.FAILED',
            validationErrors: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.') || 'body',
              message: issue.message,
            })),
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      const next = TrainerWorkoutExerciseSchema.parse({
        ...parsed.data,
        id: `exercise-${++nextId}`,
        category: parsed.data.category || parsed.data.muscle,
        muscleGroup: [parsed.data.muscle],
        isActive: true,
      });
      records = [next, ...records];
      return trainerMockJson({ success: true, message: 'TrainerWorkoutExercise created.', data: next }, { status: StatusCodes.CREATED });
    });
  }),

  http.patch('*/api/v1/trainer/trainer_workout/exercises/:id', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      const idx = records.findIndex((r) => r.id === params.id);
      if (idx < 0) return trainerMockJson({ success: false, message: 'Exercise not found', data: null }, { status: StatusCodes.NOT_FOUND });
      const parsed = TrainerWorkoutUpdateExerciseSchema.safeParse(await request.json());
      if (!parsed.success) {
        return trainerMockJson(
          {
            success: false,
            message: 'Validation failed.',
            data: null,
            error: 'Bad Request',
            errorCode: 'VALIDATION.DTO.FAILED',
            validationErrors: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.') || 'body',
              message: issue.message,
            })),
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      const next = mapTrainerWorkoutExerciseUpdate(records[idx]!, parsed.data);
      records = records.map((r, i) => (i === idx ? next : r));
      return trainerMockJson({ success: true, message: 'TrainerWorkoutExercise updated.', data: next });
    });
  }),

  http.delete('*/api/v1/trainer/trainer_workout/exercises/:id', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      if (!records.some((r) => r.id === params.id)) {
        return trainerMockJson({ success: false, message: 'Exercise not found', data: null }, { status: StatusCodes.NOT_FOUND });
      }
      records = records.filter((r) => r.id !== params.id);
      return trainerMockJson({ success: true, message: 'TrainerWorkoutExercise deleted.', data: null });
    });
  }),
];
