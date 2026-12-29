import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { env } from '@/config/env';
import { TRAINER_COACHING_WORKOUT_PLANS_API } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/trainer_coaching_workout_plans.url_config';
import { TrainerWorkoutMockHandlers, resetTrainerWorkoutMockData } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/mocks/handlers/TrainerCoachingWorkoutPlansMockHandlers';

const server = setupServer(...TrainerWorkoutMockHandlers);
const base = env.NEXT_PUBLIC_API_URL;
const LEGACY_EXERCISES_PATH = '/api/v1/trainer/trainer_workout/exercises';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
beforeEach(() => { resetTrainerWorkoutMockData(); server.resetHandlers(); });

describe('Trainer workout mock mutation contracts', () => {
  it('replays a workout create with X-Cache header and rejects mismatched payloads with 409', async () => {
    const payload = { name: 'RBG idempotent plan', level: 'Beginner', days: 3, exercises: 1, focus: 'Strength', duration: '45 mins', tags: 'strength', workoutExercises: [{ name: 'Squat', sets: 3, reps: '10' }] };
    const url = `${base}${TRAINER_COACHING_WORKOUT_PLANS_API.WORKOUTS}`;
    const request = (body = payload) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'rbg-workout-create' }, body: JSON.stringify(body) });
    const firstRes = await request();
    const replayRes = await request();
    const mismatchRes = await request({ ...payload, name: 'Different name' });
    expect(firstRes.status).toBe(201);
    expect(replayRes.status).toBe(201);
    expect(replayRes.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    expect(mismatchRes.status).toBe(409);
    const first = await firstRes.json();
    const replay = await replayRes.json();
    expect(replay.data.id).toBe(first.data.id);
    const list = await (await fetch(`${url}?page=1&limit=10`)).json();
    expect(list.data.total).toBe(4);
  });
  it('rejects immutable/unknown PATCH fields without changing the record', async () => {
    const url = `${base}${TRAINER_COACHING_WORKOUT_PLANS_API.WORKOUT('wk-1')}`;
    const invalid = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'overwritten', status: 'disabled' }) });
    expect(invalid.status).toBe(400);
    const errBody = await invalid.json();
    expect(errBody.error).toBe('Bad Request');
    expect(errBody.errorCode).toBe('VALIDATION.DTO.FAILED');
    const fetched = await (await fetch(`${base}${TRAINER_COACHING_WORKOUT_PLANS_API.WORKOUTS}?page=1&limit=10`)).json();
    expect(fetched.data.workouts.some((item: { id: string }) => item.id === 'wk-1')).toBe(true);
    expect(fetched.data.workouts.some((item: { id: string }) => item.id === 'overwritten')).toBe(false);
  });
  it('replays exercise creation for the same idempotency key and keeps distinct keys independent', async () => {
    const url = `${base}${LEGACY_EXERCISES_PATH}`;
    const request = (key: string) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ name: 'RBG test exercise', muscle: 'Legs', difficulty: 'Beginner' }) });
    const firstRes = await request('exercise-create-replay');
    const replayRes = await request('exercise-create-replay');
    expect(firstRes.status).toBe(201);
    expect(replayRes.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    const first = await firstRes.json();
    const replay = await replayRes.json();
    expect(replay.data.id).toBe(first.data.id);
    const distinct = await (await request('exercise-create-distinct')).json();
    expect(distinct.data.id).not.toBe(first.data.id);
    const list = await (await fetch(`${url}?page=1&limit=10&search=RBG+test+exercise`)).json();
    expect(list.data.total).toBe(2);
  });
  it('rejects invalid PATCH date values and reversed ranges without mutating the workout', async () => {
    const url = `${base}${TRAINER_COACHING_WORKOUT_PLANS_API.WORKOUT('wk-1')}`;
    const invalidDates = [
      { startDate: '2026-02-31' },
      { startDate: '2026-06-02', endDate: '2026-06-01' },
    ];
    for (const patch of invalidDates) {
      const response = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      expect(response.status).toBe(400);
    }
    const fetched = await (await fetch(`${base}${TRAINER_COACHING_WORKOUT_PLANS_API.WORKOUTS}?page=1&limit=10`)).json();
    const original = fetched.data.workouts.find((item: { id: string }) => item.id === 'wk-1');
    expect(original).toBeDefined();
    expect(original.startDate).toBeUndefined();
    expect(original.endDate).toBeUndefined();
  });

  it('rejects invalid exercise PATCH fields without changing the record', async () => {
    const url = `${base}${LEGACY_EXERCISES_PATH}/ex-1`;
    const invalid = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'overwritten', isActive: false }) });
    expect(invalid.status).toBe(400);
    const fetched = await (await fetch(`${base}${LEGACY_EXERCISES_PATH}?page=1&limit=10`)).json();
    expect(fetched.data.exercises.some((item: { id: string }) => item.id === 'ex-1')).toBe(true);
    expect(fetched.data.exercises.some((item: { id: string }) => item.id === 'overwritten')).toBe(false);
  });

  it('returns assigned members and validates + replays workout assignment mutations', async () => {
    const membersRes = await (await fetch(`${base}${TRAINER_COACHING_WORKOUT_PLANS_API.ASSIGNED_MEMBERS}`)).json();
    expect(membersRes.success).toBe(true);
    expect(membersRes.data.length).toBeGreaterThan(0);

    const assignUrl = `${base}${TRAINER_COACHING_WORKOUT_PLANS_API.ASSIGN_WORKOUT('wk-1')}`;
    const invalid = await fetch(assignUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberIds: [] }),
    });
    expect(invalid.status).toBe(400);

    const assignReq = () => fetch(assignUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'assign-wk1-replay' },
      body: JSON.stringify({ memberIds: ['m-1', 'm-2'] }),
    });
    const first = await (await assignReq()).json();
    const replay = await (await assignReq()).json();
    expect(first.success).toBe(true);
    expect(first.data).toEqual({ workoutPlanId: 'wk-1', assignedMemberIds: ['m-1', 'm-2'] });
    expect(replay).toEqual(first);
  });
});
