import { http, HttpResponse } from 'msw';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/config/manager_workout_diet_library_workout_plan_management.url_config';
import { MOCK_MANAGER_WORKOUT_PLANSS } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/mocks/fixtures/ManagerWorkoutPlanManagementMockData';
import type { Workout } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/types/manager_workout_diet_library_workout_plan_management.types';

let MOCK_DB = [...MOCK_MANAGER_WORKOUT_PLANSS];

export let mockWorkoutIdCounter = 1000;

function createMockRequestId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `mock-req-${Date.now()}`;
}

/** Resets the in-memory mock database and ID counter between test runs. */
export function resetManagerWorkoutPlanManagementMockState(): void {
  MOCK_DB = [...MOCK_MANAGER_WORKOUT_PLANSS];
  mockWorkoutIdCounter = 1000;
}

export const managerWorkoutHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
    const level = url.searchParams.get('level');
    const rawPage = Number.parseInt(url.searchParams.get('page') || '1', 10);
    const rawLimit = Number.parseInt(
      url.searchParams.get('limit') || String(MANAGER_ITEMS_PER_PAGE),
      10,
    );
    const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isSafeInteger(rawLimit) && rawLimit > 0 ? rawLimit : MANAGER_ITEMS_PER_PAGE;

    let results = [...MOCK_DB];

    if (search) {
      results = results.filter(
        (w) =>
          w.name.toLowerCase().includes(search) ||
          w.focus.toLowerCase().includes(search) ||
          w.tags?.some((tag) => tag.toLowerCase().includes(search)),
      );
    }

    if (level && level !== 'ALL') {
      results = results.filter((w) => w.level === level);
    }

    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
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
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE), async ({ request }) => {
    const body = (await request.json()) as Partial<Workout>;
    const newWorkout: Workout = {
      ...body,
      id: `wk-${mockWorkoutIdCounter++}`,
      name: body.name || 'New Workout',
      level: body.level || 'BEGINNER',
      days: body.days || 1,
      exercises: body.exercises || 1,
      focus: body.focus || 'General',
      duration: body.duration || '30 min',
      tags: body.tags || [],
    } as Workout;

    MOCK_DB = [newWorkout, ...MOCK_DB];
    return HttpResponse.json(
      {
        success: true,
        requestId: createMockRequestId(),
        message: 'Workout created successfully',
        data: newWorkout,
      },
      { status: 201 },
    );
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE}/:id`), async ({ request, params }) => {
    const { id } = params;
    const body = (await request.json()) as Partial<Workout>;
    const index = MOCK_DB.findIndex((w) => w.id === id);
    if (index === -1) {
      return HttpResponse.json(
        {
          success: false,
          requestId: createMockRequestId(),
          errorCode: 'WORKOUT_NOT_FOUND',
          statusCode: MANAGER_HTTP_STATUS.NOT_FOUND,
          message: 'Workout not found',
          data: null,
        },
        { status: MANAGER_HTTP_STATUS.NOT_FOUND },
      );
    }

    MOCK_DB[index] = { ...MOCK_DB[index], ...body } as Workout;
    return HttpResponse.json({
      success: true,
      requestId: createMockRequestId(),
      message: 'Workout updated successfully',
      data: MOCK_DB[index],
    });
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE}/:id`), ({ params }) => {
    const { id } = params;
    const index = MOCK_DB.findIndex((w) => w.id === id);
    if (index === -1) {
      return HttpResponse.json(
        {
          success: false,
          requestId: createMockRequestId(),
          errorCode: 'WORKOUT_NOT_FOUND',
          statusCode: MANAGER_HTTP_STATUS.NOT_FOUND,
          message: 'Workout not found',
          data: null,
        },
        { status: MANAGER_HTTP_STATUS.NOT_FOUND },
      );
    }

    MOCK_DB = MOCK_DB.filter((w) => w.id !== id);
    return HttpResponse.json({
      success: true,
      requestId: createMockRequestId(),
      message: 'Workout deleted successfully',
      data: { id: String(id) },
    });
  }),
];
