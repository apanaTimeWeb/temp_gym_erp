import { MANAGER_LIBRARY_DIET_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/config/manager_library_diet_plans.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MOCK_MANAGER_DIET_PLANS } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/mocks/fixtures/ManagerLibraryDietPlansDietMockData';
import { MOCK_MANAGER_EXERCISES } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/mocks/fixtures/ManagerLibraryDietPlansMockData';
import type { Exercise, DietPlan } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/types/manager_library_diet_plans.types';

let mockExercises = structuredClone(MOCK_MANAGER_EXERCISES);
let mockDietPlans = structuredClone(MOCK_MANAGER_DIET_PLANS);
export let mockExerciseIdCounter = 1000;
let mockDietPlanIdCounter = 1000;
const idempotencyResponses = new Map<string, { fingerprint: string; status: number; body: unknown }>();

export function resetManagerLibraryDietPlansMockState(): void {
  mockExercises = structuredClone(MOCK_MANAGER_EXERCISES);
  mockDietPlans = structuredClone(MOCK_MANAGER_DIET_PLANS);
  mockExerciseIdCounter = 1000;
  mockDietPlanIdCounter = 1000;
  idempotencyResponses.clear();
}

function positiveInt(raw: string | null, fallback: number, max = 100): number {
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? Math.min(num, max) : fallback;
}

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function fail(message: string, errorCode: string, statusCode: number) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode, requestId: crypto.randomUUID() },
    { status: statusCode },
  );
}

function replayIfPresent(request: Request, fingerprint: string) {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (!key) return null;
  const hit = idempotencyResponses.get(key);
  if (!hit) return null;
  if (hit.fingerprint !== fingerprint) return fail('Idempotency-Key reused with different payload', 'IDEMPOTENCY_KEY_REUSED', StatusCodes.CONFLICT);
  return HttpResponse.json(structuredClone(hit.body) as Record<string, unknown>, {
    status: hit.status,
    headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
  });
}

function saveIdempotency(request: Request, fingerprint: string, status: number, body: unknown): void {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (key) idempotencyResponses.set(key, { fingerprint, status, body: structuredClone(body) });
}

export const managerLibraryHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.EXERCISES_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const page = positiveInt(url.searchParams.get('page'), 1);
    const limit = positiveInt(url.searchParams.get('limit'), 12);
    const results = search
      ? mockExercises.filter((e) => e.name.toLowerCase().includes(search) || Boolean(e.category?.toLowerCase().includes(search)))
      : mockExercises;
    const total = results.length;
    const start = (page - 1) * limit;
    return HttpResponse.json({
      requestId: crypto.randomUUID(),
      success: true,
      message: 'Exercises fetched',
      data: { exercises: structuredClone(results.slice(start, start + limit)), total },
      meta: buildMeta(total, page, limit),
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.EXERCISES_BASE), async ({ request }) => {
    let body: Partial<Exercise>;
    try {
      body = (await request.json()) as Partial<Exercise>;
    } catch {
      return fail('Malformed JSON payload', 'EXERCISE.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `POST:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const name = String(body.name ?? '').trim();
    if (!name) return fail('Exercise name is required.', 'EXERCISE.VALIDATION_ERROR', StatusCodes.BAD_REQUEST);
    const newExercise: Exercise = { ...body, id: `ex-${mockExerciseIdCounter++}`, name, muscleGroup: body.muscleGroup || [], category: body.category || '', difficulty: body.difficulty || 'BEGINNER', isActive: body.isActive !== undefined ? body.isActive : true };
    mockExercises = [newExercise, ...mockExercises];
    const envelope = { requestId: crypto.randomUUID(), success: true, message: 'Exercise created successfully', data: structuredClone(newExercise) };
    saveIdempotency(request, fingerprint, StatusCodes.CREATED, envelope);
    return HttpResponse.json(envelope, { status: StatusCodes.CREATED });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_LIBRARY_DIET_PLANS_API.EXERCISES_BASE}/:id`), async ({ request, params }) => {
    let body: Partial<Exercise>;
    try {
      body = (await request.json()) as Partial<Exercise>;
    } catch {
      return fail('Malformed JSON payload', 'EXERCISE.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `PATCH:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const index = mockExercises.findIndex((e) => e.id === params.id);
    if (index === -1) return fail('Exercise not found', 'NOT_FOUND', StatusCodes.NOT_FOUND);
    mockExercises[index] = { ...mockExercises[index]!, ...body, id: mockExercises[index]!.id } as Exercise;
    const envelope = { requestId: crypto.randomUUID(), success: true, message: 'Exercise updated successfully', data: structuredClone(mockExercises[index]) };
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_LIBRARY_DIET_PLANS_API.EXERCISES_BASE}/:id`), ({ request, params }) => {
    const fingerprint = `DELETE:${new URL(request.url).pathname}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const before = mockExercises.length;
    mockExercises = mockExercises.filter((e) => e.id !== params.id);
    if (mockExercises.length === before) return fail('Exercise not found', 'NOT_FOUND', StatusCodes.NOT_FOUND);
    const envelope = { requestId: crypto.randomUUID(), success: true, message: 'Exercise deleted successfully', data: { id: String(params.id) } };
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const goal = (url.searchParams.get('goal') ?? '').trim().toLowerCase();
    const delReqParam = url.searchParams.get('deletionRequested');
    const page = positiveInt(url.searchParams.get('page'), 1);
    const limit = positiveInt(url.searchParams.get('limit'), 12);
    const results = mockDietPlans.filter((plan) => {
      const matchSearch = !search || `${plan.name} ${plan.goal} ${plan.description || ''}`.toLowerCase().includes(search);
      const matchGoal = !goal || goal === 'all' || plan.goal.toLowerCase() === goal;
      const matchDel = delReqParam === null || delReqParam === '' || Boolean((plan as { deletionRequested?: boolean }).deletionRequested) === (delReqParam === 'true');
      return matchSearch && matchGoal && matchDel;
    });
    const total = results.length;
    const start = (page - 1) * limit;
    return HttpResponse.json({
      requestId: crypto.randomUUID(),
      success: true,
      message: 'Diet plans fetched',
      data: { dietPlans: structuredClone(results.slice(start, start + limit)), total },
      meta: buildMeta(total, page, limit),
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE), async ({ request }) => {
    let body: Partial<DietPlan>;
    try {
      body = (await request.json()) as Partial<DietPlan>;
    } catch {
      return fail('Malformed JSON payload', 'DIET_PLAN.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `POST:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const name = String(body.name ?? '').trim();
    const goal = String(body.goal ?? '').trim();
    if (!name || !goal) return fail('Diet plan name and goal are required.', 'DIET_PLAN.VALIDATION_ERROR', StatusCodes.BAD_REQUEST);
    if (mockDietPlans.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      return fail('A diet plan with this title already exists.', 'DIET_PLAN.DUPLICATE_TITLE', StatusCodes.CONFLICT);
    }
    const newDietPlan: DietPlan = { ...body, id: `dp-${mockDietPlanIdCounter++}`, name, goal, meals: body.meals || [], isActive: body.isActive !== undefined ? body.isActive : true } as DietPlan;
    mockDietPlans = [newDietPlan, ...mockDietPlans];
    const envelope = { requestId: crypto.randomUUID(), success: true, message: 'Diet plan created successfully', data: structuredClone(newDietPlan) };
    saveIdempotency(request, fingerprint, StatusCodes.CREATED, envelope);
    return HttpResponse.json(envelope, { status: StatusCodes.CREATED });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE}/:id`), async ({ request, params }) => {
    let body: Partial<DietPlan>;
    try {
      body = (await request.json()) as Partial<DietPlan>;
    } catch {
      return fail('Malformed JSON payload', 'DIET_PLAN.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `PATCH:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const index = mockDietPlans.findIndex((plan) => plan.id === params.id);
    if (index === -1) return fail('Diet plan not found', 'NOT_FOUND', StatusCodes.NOT_FOUND);
    mockDietPlans[index] = { ...mockDietPlans[index]!, ...body, id: mockDietPlans[index]!.id } as DietPlan;
    const envelope = { requestId: crypto.randomUUID(), success: true, message: 'Diet plan updated successfully', data: structuredClone(mockDietPlans[index]) };
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE}/:id`), ({ request, params }) => {
    const fingerprint = `DELETE:${new URL(request.url).pathname}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const before = mockDietPlans.length;
    mockDietPlans = mockDietPlans.filter((plan) => plan.id !== params.id);
    if (mockDietPlans.length === before) return fail('Diet plan not found', 'NOT_FOUND', StatusCodes.NOT_FOUND);
    const envelope = { requestId: crypto.randomUUID(), success: true, message: 'Diet plan deleted successfully', data: { id: String(params.id) } };
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),
];
