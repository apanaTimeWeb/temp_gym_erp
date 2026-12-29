// RESPONSIBILITY: Provides MSW mutation handlers with idempotency replay semantics for members directory create, update, delete, renew, payment, and plan assignment endpoints.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MANAGER_MEMBERS_DIRECTORY_API } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';

import {
  MANAGER_MEMBERS_DIRECTORY_DIET_PLAN_TYPE_VALUES,
  MANAGER_MEMBERS_DIRECTORY_STATUS_VALUES,
  MANAGER_MEMBERS_DIRECTORY_WORKOUT_LEVEL_VALUES,
} from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory.constants';
import { MOCK_MEMBERS } from '@/app/frontend_manager/manager_members/members_directory/mocks/fixtures/ManagerMembersDirectoryMockData';
import { managerMembersMockState } from '@/app/frontend_manager/manager_members/members_directory/mocks/handlers/ManagerMembersDirectoryMockState';
import type { DietPlanSnapshot, WorkoutSnapshot } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory_snapshot.types';
import type { Member } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory.types';

async function safeParseJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json() as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function invalidJsonResponse() {
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.BAD_REQUEST,
      errorCode: 'MEMBERS.PAYLOAD.INVALID_JSON',
      message: 'Request body must be valid JSON object',
      data: null,
    },
    { status: StatusCodes.BAD_REQUEST },
  );
}

function checkMockIdempotency(idempotencyKey: string | null, fingerprint: string) {
  if (!idempotencyKey) return null;
  const existing = managerMembersMockState.idempotencyRecords.get(idempotencyKey);
  if (!existing) return null;
  if (existing.fingerprint !== fingerprint) {
    return HttpResponse.json(
      {
        success: false,
        requestId: crypto.randomUUID(),
        statusCode: StatusCodes.CONFLICT,
        errorCode: 'IDEMPOTENCY_CONFLICT',
        message: 'Idempotency-Key reused with different payload',
        data: null,
      },
      { status: StatusCodes.CONFLICT },
    );
  }
  return HttpResponse.json(existing.responseBody as Record<string, unknown>, {
    status: existing.statusCode,
    headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
  });
}

function recordMockIdempotency<T>(idempotencyKey: string | null, fingerprint: string, statusCode: number, responseBody: T): T {
  if (idempotencyKey) {
    managerMembersMockState.idempotencyRecords.set(idempotencyKey, { fingerprint, statusCode, responseBody });
  }
  return responseBody;
}

/** @description Provides mutable create/update/delete/payment/assignment handlers for the Manager Members frontend contract. */
export const managerMembersMutationHandlers = [
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERS_DIRECTORY_API.PAYMENTS(':id')), async ({ params, request }) => {
    const memberId = String(params.id);
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const body = await safeParseJsonObject(request);
    if (!body) return invalidJsonResponse();
    const fingerprint = `payment:${memberId}:${JSON.stringify(body)}`;
    const replay = checkMockIdempotency(idempotencyKey, fingerprint);
    if (replay) return replay;

    const existing = managerMembersMockState.paymentByMemberId[memberId] ?? [];
    const paymentId = managerMembersMockState.paymentIdCounter++;
    const payment = { id: `pay-${paymentId}`, amount: Number(body.amount ?? 0), method: String(body.method ?? 'UPI'), paidAt: new Date().toISOString(), status: MANAGER_MEMBERS_DIRECTORY_STATUS_VALUES.PAID, invoiceNumber: `INV-${paymentId}` };
    managerMembersMockState.paymentByMemberId[memberId] = [payment, ...existing];
    return HttpResponse.json(
      recordMockIdempotency(idempotencyKey, fingerprint, StatusCodes.CREATED, { success: true, requestId: crypto.randomUUID(), message: 'Payment recorded', data: payment }),
      { status: StatusCodes.CREATED },
    );
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERS_DIRECTORY_API.DIET_ASSIGN(':id')), async ({ params, request }) => {
    const memberId = String(params.id);
    const body = await safeParseJsonObject(request);
    if (!body) return invalidJsonResponse();
    const memberIndex = managerMembersMockState.members.findIndex((member) => member.id === memberId);
    const dietPlanId = String(body.dietPlanId ?? '');
    if (memberIndex < 0 || !dietPlanId) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Member or diet plan not found', data: null }, { status: StatusCodes.NOT_FOUND });
    const availableDietPlans: DietPlanSnapshot[] = [
      { id: 'dp1', name: 'Weight Loss Plan', description: 'Balanced calorie-controlled meal plan', type: MANAGER_MEMBERS_DIRECTORY_DIET_PLAN_TYPE_VALUES[0], calories: 1500, protein: 120, carbs: 100, fats: 50, meals: [] },
      { id: 'dp2', name: 'Muscle Gain Plan', description: 'Protein-forward muscle-building meal plan', type: MANAGER_MEMBERS_DIRECTORY_DIET_PLAN_TYPE_VALUES[1], calories: 2400, protein: 180, carbs: 260, fats: 70, meals: [] },
    ];
    const selectedDietPlan = availableDietPlans.find((plan) => plan.id === dietPlanId);
    if (!selectedDietPlan) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Diet plan not found', data: null }, { status: StatusCodes.NOT_FOUND });
    managerMembersMockState.members[memberIndex] = { ...managerMembersMockState.members[memberIndex]!, assignedDiet: selectedDietPlan };
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Diet plan assigned', data: { success: true } });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERS_DIRECTORY_API.WORKOUT_ASSIGN(':id')), async ({ params, request }) => {
    const memberId = String(params.id);
    const body = await safeParseJsonObject(request);
    if (!body) return invalidJsonResponse();
    const memberIndex = managerMembersMockState.members.findIndex((member) => member.id === memberId);
    const workoutId = String(body.workoutId ?? '');
    if (memberIndex < 0 || !workoutId) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Member or workout not found', data: null }, { status: StatusCodes.NOT_FOUND });
    const availableWorkouts: WorkoutSnapshot[] = [
      { id: 'wp1', name: 'Beginner Routine', description: 'Introductory full-body routine', level: MANAGER_MEMBERS_DIRECTORY_WORKOUT_LEVEL_VALUES[0], daysPerWeek: 3, goal: 'General Fitness', days: [{ day: 1, focus: 'Full body', exercises: [] }, { day: 2, focus: 'Mobility', exercises: [] }, { day: 3, focus: 'Conditioning', exercises: [] }] },
      { id: 'wp2', name: 'Strength Builder', description: 'Progressive strength training routine', level: MANAGER_MEMBERS_DIRECTORY_WORKOUT_LEVEL_VALUES[1], daysPerWeek: 5, goal: 'Muscle Gain', days: [{ day: 1, focus: 'Upper body', exercises: [] }, { day: 2, focus: 'Lower body', exercises: [] }, { day: 3, focus: 'Push', exercises: [] }, { day: 4, focus: 'Pull', exercises: [] }, { day: 5, focus: 'Legs', exercises: [] }] },
    ];
    const selectedWorkout = availableWorkouts.find((workout) => workout.id === workoutId);
    if (!selectedWorkout) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Workout not found', data: null }, { status: StatusCodes.NOT_FOUND });
    managerMembersMockState.members[memberIndex] = { ...managerMembersMockState.members[memberIndex]!, assignedWorkout: selectedWorkout };
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Workout assigned', data: { success: true } });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERS_DIRECTORY_API.BASE), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const body = await safeParseJsonObject(request);
    if (!body) return invalidJsonResponse();
    const fingerprint = `create:${JSON.stringify(body)}`;
    const replay = checkMockIdempotency(idempotencyKey, fingerprint);
    if (replay) return replay;

    const template = managerMembersMockState.members[0] ?? MOCK_MEMBERS[0];
    if (!template) {
      return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'No canonical member fixture is available', data: null }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
    }
    const newMember = { ...structuredClone(template), ...(body as Partial<Member>), id: `mem-${managerMembersMockState.memberIdCounter++}` } as Member;
    managerMembersMockState.members = [newMember, ...managerMembersMockState.members];
    return HttpResponse.json(
      recordMockIdempotency(idempotencyKey, fingerprint, StatusCodes.CREATED, { success: true, requestId: crypto.randomUUID(), message: 'Created', data: newMember }),
      { status: StatusCodes.CREATED },
    );
  }),

  http.patch(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERS_DIRECTORY_API.GET_ONE(':id')), async ({ request, params }) => {
    const id = String(params.id);
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const body = await safeParseJsonObject(request);
    if (!body) return invalidJsonResponse();
    const fingerprint = `patch:${id}:${JSON.stringify(body)}`;
    const replay = checkMockIdempotency(idempotencyKey, fingerprint);
    if (replay) return replay;

    const idx = managerMembersMockState.members.findIndex((member) => member.id === id);
    if (idx === -1) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Not found', data: null }, { status: StatusCodes.NOT_FOUND });
    const current = managerMembersMockState.members[idx];
    managerMembersMockState.members[idx] = { ...current, ...(body as Partial<Member>) } as Member;
    return HttpResponse.json(recordMockIdempotency(idempotencyKey, fingerprint, StatusCodes.OK, { success: true, requestId: crypto.randomUUID(), message: 'Updated', data: managerMembersMockState.members[idx] }));
  }),

  http.delete(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERS_DIRECTORY_API.GET_ONE(':id')), ({ request, params }) => {
    const id = String(params.id);
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const fingerprint = `delete:${id}`;
    const replay = checkMockIdempotency(idempotencyKey, fingerprint);
    if (replay) return replay;

    if (!managerMembersMockState.members.some((member) => member.id === id)) {
      return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Member not found', data: null }, { status: StatusCodes.NOT_FOUND });
    }
    managerMembersMockState.members = managerMembersMockState.members.filter((member) => member.id !== id);
    return HttpResponse.json(recordMockIdempotency(idempotencyKey, fingerprint, StatusCodes.OK, { success: true, requestId: crypto.randomUUID(), message: 'Removed', data: { id } }));
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERS_DIRECTORY_API.RENEW(':id')), async ({ request, params }) => {
    const id = String(params.id);
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const body = await safeParseJsonObject(request);
    if (!body) return invalidJsonResponse();
    const fingerprint = `renew:${id}:${JSON.stringify(body)}`;
    const replay = checkMockIdempotency(idempotencyKey, fingerprint);
    if (replay) return replay;

    const memberIndex = managerMembersMockState.members.findIndex((member) => member.id === id);
    if (memberIndex === -1) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Member not found', data: null }, { status: StatusCodes.NOT_FOUND });
    const current = managerMembersMockState.members[memberIndex];
    if (!current) return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Member not found', data: null }, { status: StatusCodes.NOT_FOUND });
    const renewed = { ...current, expiryDate: String(body.newExpiryDate || current.expiryDate), planId: String(body.planId || current.planId), pendingAmount: 0 } as Member;
    managerMembersMockState.members[memberIndex] = renewed;
    return HttpResponse.json(recordMockIdempotency(idempotencyKey, fingerprint, StatusCodes.OK, { success: true, requestId: crypto.randomUUID(), message: 'Renewed', data: renewed }));
  }),
];
