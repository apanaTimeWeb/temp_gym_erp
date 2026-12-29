import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/config/manager_workout_diet_library_workout_plan_management.url_config';
import { MANAGER_WORKOUT_PLANS_LEVEL_VALUES } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/constants/manager_workout_plans.constants';
import {
  MANAGER_WORKOUT_PLANS_MAX_DAYS,
  MANAGER_WORKOUT_PLANS_MAX_EXERCISES,
} from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/constants/manager_workout_plans_shared.constants';
import { MOCK_MANAGER_WORKOUT_PLANSS } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/mocks/fixtures/ManagerWorkoutPlanManagementMockData';
import type { Workout } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/types/manager_workout_diet_library_workout_plan_management.types';

let MOCK_DB: Workout[] = structuredClone(MOCK_MANAGER_WORKOUT_PLANSS);
const VALID_LEVELS = new Set<string>(MANAGER_WORKOUT_PLANS_LEVEL_VALUES);
const idempotencyCache = new Map<string, { status: number; body: Record<string, unknown> }>();

export let mockWorkoutIdCounter = 1000;

function createMockRequestId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `mock-req-${Date.now()}`;
}

function getIdempotencyKey(request: Request): string {
  return (request.headers.get('Idempotency-Key') ?? request.headers.get('X-Idempotency-Key') ?? '').trim();
}

function buildError(statusCode: number, errorCode: string, message: string) {
  return HttpResponse.json(
    {
      success: false,
      requestId: createMockRequestId(),
      errorCode,
      error: message,
      statusCode,
      message,
      data: null,
    },
    { status: statusCode },
  );
}

/** Resets the in-memory mock database, ID counter, and idempotency replay cache between test runs. */
export function resetManagerWorkoutPlanManagementMockState(): void {
  MOCK_DB = structuredClone(MOCK_MANAGER_WORKOUT_PLANSS);
  mockWorkoutIdCounter = 1000;
  idempotencyCache.clear();
}

export const managerWorkoutHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
    const level = url.searchParams.get('level')?.trim().toUpperCase() ?? '';
    const rawPage = Number.parseInt(url.searchParams.get('page') || '1', 10);
    const rawLimit = Number.parseInt(
      url.searchParams.get('limit') || String(MANAGER_ITEMS_PER_PAGE),
      10,
    );
    const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isSafeInteger(rawLimit) && rawLimit > 0 ? Math.min(100, rawLimit) : MANAGER_ITEMS_PER_PAGE;

    let results = structuredClone(MOCK_DB);

    if (search) {
      results = results.filter(
        (w) =>
          w.name.toLowerCase().includes(search) ||
          w.focus.toLowerCase().includes(search) ||
          w.duration.toLowerCase().includes(search) ||
          w.tags?.some((tag) => tag.toLowerCase().includes(search)),
      );
    }

    if (level && level !== 'ALL') {
      results = results.filter((w) => w.level.toUpperCase() === level);
    }

    const total = results.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginated = results.slice(start, start + limit);

    return HttpResponse.json({
      success: true,
      requestId: createMockRequestId(),
      message: 'Workouts fetched',
      data: { workouts: paginated, total },
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: totalPages > 0 && page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE), async ({ request }) => {
    const key = getIdempotencyKey(request);
    if (key) {
      const hit = idempotencyCache.get(`POST:${key}`);
      if (hit) {
        return HttpResponse.json(structuredClone(hit.body), {
          status: hit.status,
          headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
        });
      }
    }

    let body: Partial<Workout>;
    try {
      body = (await request.json()) as Partial<Workout>;
    } catch {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_PAYLOAD', 'Malformed JSON payload.');
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const level = typeof body.level === 'string' ? body.level.trim().toUpperCase() : 'BEGINNER';
    const focus = typeof body.focus === 'string' ? body.focus.trim() : '';
    const duration = typeof body.duration === 'string' ? body.duration.trim() : '';
    const days = body.days;
    const exercises = Number(body.exercises);

    if (name.length < 2 || name.length > 140) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_NAME', 'Workout plan name must be 2–140 characters.');
    }
    if (!VALID_LEVELS.has(level)) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_LEVEL', 'Workout plan level must be BEGINNER, INTERMEDIATE, or ADVANCED.');
    }
    const isValidDays = (val: unknown): val is Workout['days'] =>
      (typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= MANAGER_WORKOUT_PLANS_MAX_DAYS) ||
      (Array.isArray(val) && val.length >= 1 && val.length <= MANAGER_WORKOUT_PLANS_MAX_DAYS);
    if (!isValidDays(days)) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_DAYS', 'Workout plan days must be between 1 and 365.');
    }
    if (!Number.isInteger(exercises) || exercises < 1 || exercises > MANAGER_WORKOUT_PLANS_MAX_EXERCISES) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_EXERCISES', 'Workout plan exercises must be between 1 and 500.');
    }
    if (focus.length < 2 || focus.length > 80) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_FOCUS', 'Workout plan focus must be 2–80 characters.');
    }
    if (duration.length < 2 || duration.length > 40) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_DURATION', 'Workout plan duration must be 2–40 characters.');
    }
    if (MOCK_DB.some((w) => w.name.toLowerCase() === name.toLowerCase())) {
      return buildError(StatusCodes.CONFLICT, 'WORKOUTS.PLAN.DUPLICATE_TITLE', 'A workout plan with this name already exists.');
    }

    const newWorkout: Workout = {
      id: `wk-${mockWorkoutIdCounter++}`,
      name,
      level: level as Workout['level'],
      days: structuredClone(days),
      exercises,
      focus,
      duration,
      tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [],
      ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
    };

    MOCK_DB = [newWorkout, ...MOCK_DB];
    const responseBody = {
      success: true,
      requestId: createMockRequestId(),
      message: 'Workout created successfully',
      data: structuredClone(newWorkout),
    };
    if (key) idempotencyCache.set(`POST:${key}`, { status: StatusCodes.CREATED, body: responseBody });
    return HttpResponse.json(structuredClone(responseBody), { status: StatusCodes.CREATED });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE}/:id`), async ({ request, params }) => {
    const id = String(params.id);
    const key = getIdempotencyKey(request);
    if (key) {
      const hit = idempotencyCache.get(`PATCH:${id}:${key}`);
      if (hit) {
        return HttpResponse.json(structuredClone(hit.body), {
          status: hit.status,
          headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
        });
      }
    }

    let body: Partial<Workout>;
    try {
      body = (await request.json()) as Partial<Workout>;
    } catch {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_PAYLOAD', 'Malformed JSON payload.');
    }

    const index = MOCK_DB.findIndex((w) => w.id === id);
    if (index === -1) {
      return buildError(StatusCodes.NOT_FOUND, 'WORKOUTS.PLAN.NOT_FOUND', 'Workout plan not found.');
    }

    const nextName = body.name !== undefined ? String(body.name).trim() : MOCK_DB[index].name;
    if (nextName.length < 2 || nextName.length > 140) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_NAME', 'Workout plan name must be 2–140 characters.');
    }
    if (MOCK_DB.some((w) => w.id !== id && w.name.toLowerCase() === nextName.toLowerCase())) {
      return buildError(StatusCodes.CONFLICT, 'WORKOUTS.PLAN.DUPLICATE_TITLE', 'A workout plan with this name already exists.');
    }

    const nextLevel = body.level !== undefined ? String(body.level).trim().toUpperCase() : MOCK_DB[index].level;
    if (!VALID_LEVELS.has(nextLevel)) {
      return buildError(StatusCodes.BAD_REQUEST, 'WORKOUTS.PLAN.INVALID_LEVEL', 'Workout plan level must be BEGINNER, INTERMEDIATE, or ADVANCED.');
    }

    const updated: Workout = {
      ...MOCK_DB[index],
      ...body,
      id,
      name: nextName,
      level: nextLevel as Workout['level'],
      ...(body.tags !== undefined
        ? { tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [] }
        : {}),
    };
    MOCK_DB[index] = updated;
    const responseBody = {
      success: true,
      requestId: createMockRequestId(),
      message: 'Workout updated successfully',
      data: structuredClone(updated),
    };
    if (key) idempotencyCache.set(`PATCH:${id}:${key}`, { status: StatusCodes.OK, body: responseBody });
    return HttpResponse.json(structuredClone(responseBody));
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE}/:id`), ({ request, params }) => {
    const id = String(params.id);
    const key = getIdempotencyKey(request);
    if (key) {
      const hit = idempotencyCache.get(`DELETE:${id}:${key}`);
      if (hit) {
        return HttpResponse.json(structuredClone(hit.body), {
          status: hit.status,
          headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
        });
      }
    }

    const index = MOCK_DB.findIndex((w) => w.id === id);
    if (index === -1) {
      return buildError(StatusCodes.NOT_FOUND, 'WORKOUTS.PLAN.NOT_FOUND', 'Workout plan not found.');
    }

    MOCK_DB = MOCK_DB.filter((w) => w.id !== id);
    const responseBody = {
      success: true,
      requestId: createMockRequestId(),
      message: 'Workout deleted successfully',
      data: { id },
    };
    if (key) idempotencyCache.set(`DELETE:${id}:${key}`, { status: StatusCodes.OK, body: responseBody });
    return HttpResponse.json(structuredClone(responseBody));
  }),
];
