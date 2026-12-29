import { delay, http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_API } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/trainer_coaching_diet_library_and_assignments.url_config';
import {
  TRAINER_LIBRARY_MOCK_LIBRARY_ASSIGNED_MEMBERS,
  TRAINER_LIBRARY_MOCK_LIBRARY_DIET_PLANS,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/mocks/fixtures/TrainerCoachingDietLibraryAndAssignmentsMockData';
import {
  replayTrainerMockMutation,
  resetTrainerMockMutationReplays,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/mocks/utils/TrainerCoachingDietLibraryAndAssignmentsIdempotentMockResponse';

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

let dietPlansDB = structuredClone(TRAINER_LIBRARY_MOCK_LIBRARY_DIET_PLANS);
let assignedMembersDB = structuredClone(TRAINER_LIBRARY_MOCK_LIBRARY_ASSIGNED_MEMBERS);

/** Reset both mutable fixtures and idempotency replay state between tests. */
export function resetTrainerLibraryMockState(): void {
  dietPlansDB = structuredClone(TRAINER_LIBRARY_MOCK_LIBRARY_DIET_PLANS);
  assignedMembersDB = structuredClone(TRAINER_LIBRARY_MOCK_LIBRARY_ASSIGNED_MEMBERS);
  resetTrainerMockMutationReplays();
}

export const TrainerLibraryMockHandlers = [
  http.get(`*${TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_API.DIET_PLANS_BASE}`, async ({ request }) => {
    await delay(20);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase() ?? '';
    const goal = url.searchParams.get('goal') ?? 'All';
    const rawPage = Number(url.searchParams.get('page') ?? '1');
    const rawLimit = Number(url.searchParams.get('limit') ?? '10');
    const sortBy = url.searchParams.get('sortBy') ?? 'name';
    const sortDirection = url.searchParams.get('sortDirection') === 'desc' ? -1 : 1;
    if (!Number.isSafeInteger(rawPage) || rawPage < 1 || !Number.isSafeInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) {
      return trainerMockJson({ success: false, message: 'Invalid pagination values.', data: null }, { status: StatusCodes.BAD_REQUEST });
    }
    const filtered = dietPlansDB
      .filter((plan) => (!search || plan.name.toLowerCase().includes(search)) && (goal === 'All' || plan.goal === goal))
      .sort((a, b) => {
        if (sortBy === 'calories') return ((a.calories ?? 0) - (b.calories ?? 0)) * sortDirection;
        if (sortBy === 'protein') return ((a.protein ?? 0) - (b.protein ?? 0)) * sortDirection;
        return a.name.localeCompare(b.name) * sortDirection;
      });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / rawLimit);
    return trainerMockJson({
      success: true,
      message: 'Diet plans loaded.',
      data: { dietPlans: filtered.slice((rawPage - 1) * rawLimit, rawPage * rawLimit), total },
      meta: {
        total,
        page: rawPage,
        limit: rawLimit,
        totalPages,
        hasNextPage: totalPages > 0 && rawPage < totalPages,
        hasPrevPage: totalPages > 0 && rawPage > 1,
      },
    });
  }),

  http.post(`*${TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_API.DIET_PLANS_BASE}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(20);
      const body = (await request.json()) as Record<string, unknown>;
      const newPlan = {
        id: `diet-${dietPlansDB.length + 1}`,
        name: typeof body.name === 'string' ? body.name : 'Custom Plan',
        goal: typeof body.goal === 'string' ? body.goal : 'Weight Loss',
        calories: typeof body.calories === 'number' ? body.calories : 2000,
        protein: typeof body.protein === 'number' ? body.protein : 150,
        carbs: typeof body.carbs === 'number' ? body.carbs : 200,
        fats: typeof body.fats === 'number' ? body.fats : 60,
        description: typeof body.description === 'string' ? body.description : '',
        meals: Array.isArray(body.meals) ? (body.meals as typeof dietPlansDB[number]['meals']) : [],
        isActive: true,
      };
      dietPlansDB.unshift(newPlan);
      return trainerMockJson({ success: true, message: 'Diet plan created.', data: newPlan }, { status: StatusCodes.CREATED });
    });
  }),

  http.patch('*/api/v1/trainer/trainer_library/diet-plans/:id', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(20);
      const idx = dietPlansDB.findIndex((p) => p.id === String(params.id));
      if (idx === -1) {
        return trainerMockJson({ success: false, message: 'Diet plan not found.', data: null }, { status: StatusCodes.NOT_FOUND });
      }
      const body = (await request.json()) as Record<string, unknown>;
      dietPlansDB[idx] = { ...dietPlansDB[idx]!, ...body, id: dietPlansDB[idx]!.id };
      return trainerMockJson({ success: true, message: 'Diet plan updated.', data: dietPlansDB[idx]! });
    });
  }),

  http.post('*/api/v1/trainer/trainer_library/diet-plans/:id/request-deletion', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(20);
      const idx = dietPlansDB.findIndex((p) => p.id === String(params.id));
      if (idx === -1) {
        return trainerMockJson({ success: false, message: 'Diet plan not found.', data: null }, { status: StatusCodes.NOT_FOUND });
      }
      const body = (await request.json()) as { reason?: string };
      dietPlansDB[idx] = { ...dietPlansDB[idx]!, deletionRequested: true, deletionReason: body.reason ?? 'Trainer requested deletion' };
      return trainerMockJson({ success: true, message: 'Deletion request submitted.', data: dietPlansDB[idx]! });
    });
  }),

  http.get(`*${TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_API.ASSIGNED_MEMBERS}`, async () => {
    await delay(20);
    return trainerMockJson({ success: true, message: 'Assigned members loaded.', data: assignedMembersDB });
  }),

  http.patch('*/api/v1/trainer/trainer_library/assigned-members/:memberId/diet', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(20);
      const memberIndex = assignedMembersDB.findIndex((member) => member.id === params.memberId);
      if (memberIndex === -1) {
        return trainerMockJson({ success: false, message: 'Member not found.', data: null }, { status: StatusCodes.NOT_FOUND });
      }
      const body = (await request.json()) as { dietPlanId?: unknown };
      if (typeof body.dietPlanId !== 'string' || body.dietPlanId.trim().length === 0) {
        return trainerMockJson(
          {
            success: false,
            message: 'Validation failed.',
            data: null,
            error: 'Bad Request',
            errorCode: 'VALIDATION.DTO.FAILED',
            validationErrors: [{ field: 'dietPlanId', message: 'dietPlanId must be a valid identifier' }],
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      if (!dietPlansDB.some((plan) => plan.id === body.dietPlanId)) {
        return trainerMockJson(
          {
            success: false,
            message: 'Diet plan not found.',
            data: null,
            error: 'Not Found',
            errorCode: 'TRAINER_DIET_PLANS.ITEM.NOT_FOUND',
          },
          { status: StatusCodes.NOT_FOUND },
        );
      }
      assignedMembersDB[memberIndex] = { ...assignedMembersDB[memberIndex]!, assignedDietPlanId: body.dietPlanId };
      return trainerMockJson({ success: true, message: 'Diet plan assigned.', data: { ...assignedMembersDB[memberIndex]! } });
    });
  }),
];
