import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/config/manager_workout_diet_library_exercise_library.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MOCK_MANAGER_WORKOUT_EXERCISES } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/mocks/fixtures/ManagerExerciseLibraryExerciseMockData';
import type { ExerciseSnapshot } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/types/manager_workout_plans_snapshot.types';

let mockExercises = structuredClone(MOCK_MANAGER_WORKOUT_EXERCISES);
let mockExerciseIdCounter = 1000;
const idempotencyResponses = new Map<string, { fingerprint: string; status: number; body: unknown }>();

export function resetManagerExerciseLibraryMockState(): void {
  mockExercises = structuredClone(MOCK_MANAGER_WORKOUT_EXERCISES);
  mockExerciseIdCounter = 1000;
  idempotencyResponses.clear();
}

function positiveInteger(value: string | null, fallback: number, max = 100): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}

function nextRequestId(): string {
  return crypto.randomUUID();
}

function fail(message: string, errorCode: string, statusCode: number) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode, requestId: nextRequestId() },
    { status: statusCode },
  );
}

function replayIfPresent(request: Request, fingerprint: string) {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (!key) return null;
  const hit = idempotencyResponses.get(key);
  if (!hit) return null;
  if (hit.fingerprint !== fingerprint) {
    return fail('Idempotency-Key reused with different payload', 'IDEMPOTENCY_KEY_REUSED', StatusCodes.CONFLICT);
  }
  return HttpResponse.json(structuredClone(hit.body) as Record<string, unknown>, {
    status: hit.status,
    headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
  });
}

function saveIdempotency(request: Request, fingerprint: string, status: number, body: unknown): void {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (key) idempotencyResponses.set(key, { fingerprint, status, body: structuredClone(body) });
}

export const managerWorkoutHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUT_EXERCISES('')), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLocaleLowerCase();
    const rawLevel = (url.searchParams.get('level') ?? 'ALL').trim().toUpperCase();
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = positiveInteger(url.searchParams.get('limit'), 10);
    let filtered = structuredClone(mockExercises);
    if (search) {
      filtered = filtered.filter((exercise) =>
        exercise.name.toLocaleLowerCase().includes(search)
        || exercise.muscleGroup.some((muscle) => muscle.toLocaleLowerCase().includes(search))
        || exercise.equipment.toLocaleLowerCase().includes(search),
      );
    }
    if (rawLevel !== 'ALL') filtered = filtered.filter((exercise) => exercise.difficulty.toUpperCase() === rawLevel);
    const total = filtered.length;
    const start = (page - 1) * limit;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    return HttpResponse.json({
      success: true,
      message: 'Exercises fetched',
      data: { exercises: filtered.slice(start, start + limit), total },
      meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      requestId: nextRequestId(),
    });
  }),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE), async ({ request }) => {
    let body: Partial<ExerciseSnapshot>;
    try {
      body = (await request.json()) as Partial<ExerciseSnapshot>;
    } catch {
      return fail('Malformed JSON payload', 'EXERCISE.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `POST:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const name = String(body.name ?? '').trim();
    if (name.length < 2) return fail('Exercise name is required.', 'EXERCISE.VALIDATION_ERROR', StatusCodes.BAD_REQUEST);
    if (mockExercises.some((e) => e.name.toLowerCase() === name.toLowerCase())) {
      return fail('An exercise with this name already exists.', 'EXERCISE.DUPLICATE_NAME', StatusCodes.CONFLICT);
    }
    const exercise: ExerciseSnapshot = {
      id: `ex-${mockExerciseIdCounter++}`,
      name,
      muscleGroup: Array.isArray(body.muscleGroup) ? body.muscleGroup : [],
      difficulty: String(body.difficulty || 'BEGINNER').toUpperCase(),
      equipment: body.equipment?.trim() || 'Bodyweight',
      ...(body.category !== undefined ? { category: body.category } : {}),
    };
    mockExercises = [exercise, ...mockExercises];
    const envelope = { success: true, message: 'Exercise created', data: structuredClone(exercise), requestId: nextRequestId() };
    saveIdempotency(request, fingerprint, StatusCodes.CREATED, envelope);
    return HttpResponse.json(envelope, { status: StatusCodes.CREATED });
  }),
  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE}/:id`), async ({ request, params }) => {
    const id = String(params.id);
    let body: Partial<ExerciseSnapshot>;
    try {
      body = (await request.json()) as Partial<ExerciseSnapshot>;
    } catch {
      return fail('Malformed JSON payload', 'EXERCISE.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST);
    }
    const fingerprint = `PATCH:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    const index = mockExercises.findIndex((exercise) => exercise.id === id);
    if (index < 0) return fail('Exercise not found', 'EXERCISE.NOT_FOUND', StatusCodes.NOT_FOUND);
    const updated: ExerciseSnapshot = {
      ...mockExercises[index]!,
      ...body,
      id,
      ...(body.difficulty ? { difficulty: body.difficulty.toUpperCase() } : {}),
    };
    mockExercises = mockExercises.map((exercise) => (exercise.id === id ? updated : exercise));
    const envelope = { success: true, message: 'Exercise updated', data: structuredClone(updated), requestId: nextRequestId() };
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),
  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE}/:id`), ({ request, params }) => {
    const id = String(params.id);
    const fingerprint = `DELETE:${new URL(request.url).pathname}`;
    const replay = replayIfPresent(request, fingerprint);
    if (replay) return replay;
    if (!mockExercises.some((exercise) => exercise.id === id)) return fail('Exercise not found', 'EXERCISE.NOT_FOUND', StatusCodes.NOT_FOUND);
    mockExercises = mockExercises.filter((exercise) => exercise.id !== id);
    const envelope = { success: true, message: 'Exercise deleted', data: { id }, requestId: nextRequestId() };
    saveIdempotency(request, fingerprint, StatusCodes.OK, envelope);
    return HttpResponse.json(envelope);
  }),
];
