import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/config/manager_workout_diet_library_assigned_workout_plans.url_config';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MOCK_WORKOUT_ASSIGNMENTS } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/mocks/fixtures/ManagerWorkoutPlansAssignmentMockData';
import { MOCK_MANAGER_ASSIGNED_EXERCISES, MOCK_MANAGER_WORKOUT_PLANSS } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/mocks/fixtures/ManagerAssignedWorkoutPlansMockData';

let MOCK_DB = structuredClone(MOCK_MANAGER_WORKOUT_PLANSS);

export let mockWorkoutIdCounter = 1000;

/**
 * @description Provides the ManagerAssignedWorkoutPlansMockHandlers implementation for the workout module.
 * @edge-case Emits canonical PaginationMeta (totalPages=0 when empty), applies search/level filters, and clones returned state.
 */
export function resetManagerAssignedWorkoutPlansMockState(): void {
  MOCK_DB = structuredClone(MOCK_MANAGER_WORKOUT_PLANSS);
  mockWorkoutIdCounter = 1000;
}

function nextRequestId(): string {
  return crypto.randomUUID();
}

function parsePositiveInt(raw: string | null, fallback: number, max = 100): number {
  const num = raw === null ? fallback : Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? Math.min(num, max) : fallback;
}

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function successEnvelope<T>(data: T, message = 'Success', meta?: ReturnType<typeof buildMeta>) {
  return { success: true as const, message, data: structuredClone(data), ...(meta ? { meta } : {}), requestId: nextRequestId() };
}

export const managerWorkoutHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.ASSIGNMENTS), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const page = parsePositiveInt(url.searchParams.get('page'), 1);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 100);
    const filtered = MOCK_WORKOUT_ASSIGNMENTS.filter((item) =>
      !search || `${item.memberName} ${item.planName}`.toLowerCase().includes(search),
    );
    const start = (page - 1) * limit;
    return HttpResponse.json(
      successEnvelope(filtered.slice(start, start + limit), 'Assignments fetched', buildMeta(filtered.length, page, limit)),
    );
  }),
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const filtered = search
      ? MOCK_MANAGER_ASSIGNED_EXERCISES.filter((exercise) => exercise.name.toLowerCase().includes(search))
      : MOCK_MANAGER_ASSIGNED_EXERCISES;
    return HttpResponse.json(successEnvelope({ exercises: filtered, total: filtered.length }));
  }),
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const level = (url.searchParams.get('level') ?? '').trim();
    const page = parsePositiveInt(url.searchParams.get('page'), 1);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 12);

    let results = [...MOCK_DB];
    if (search) {
      results = results.filter((w) => w.name.toLowerCase().includes(search) || w.focus.toLowerCase().includes(search));
    }
    if (level && level.toUpperCase() !== 'ALL') {
      results = results.filter((w) => w.level === level);
    }
    const total = results.length;
    const start = (page - 1) * limit;
    return HttpResponse.json(
      successEnvelope({ workouts: results.slice(start, start + limit), total }, 'Workouts fetched', buildMeta(total, page, limit)),
    );
  }),
];
