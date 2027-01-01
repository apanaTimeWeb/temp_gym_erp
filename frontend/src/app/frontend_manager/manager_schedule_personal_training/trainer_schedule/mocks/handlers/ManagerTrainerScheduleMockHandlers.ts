import { MANAGER_TRAINER_SCHEDULE_API } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/config/manager_trainer_schedule.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { buildMockScheduleKpis, MOCK_TRAINERS } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/mocks/fixtures/ManagerTrainerScheduleMockData';
import { MANAGERSCHEDULEMANAGEMENT_MOCK_SCENARIOS, type ManagerTrainerScheduleMockScenario } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/mocks/scenarios/ManagerTrainerScheduleMockScenarios';
import type { CreateShiftDto, TrainerScheduleSummary, TrainerShift } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule.types';

const TIME_HHMM_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
let mockTrainers = structuredClone(MOCK_TRAINERS);
let mockShiftIdCounter = 1000;
const idempotencyResponses = new Map<string, { signature: string; status: number; body: unknown }>();
const scenarioAttempts = new Map<string, number>();

function nextRequestId(): string { return crypto.randomUUID(); }
function success<T>(message: string, data: T) { return { success: true as const, message, data: structuredClone(data), requestId: nextRequestId() }; }
function failure(message: string, errorCode: string, statusCode: number) { return { success: false as const, message, data: null, errorCode, statusCode, requestId: nextRequestId() }; }

function replayOrConflict(request: Request, signature: string) {
  const key = request.headers.get('Idempotency-Key');
  if (!key) return HttpResponse.json(failure('Idempotency-Key is required', 'IDEMPOTENCY_KEY_REQUIRED', StatusCodes.BAD_REQUEST), { status: StatusCodes.BAD_REQUEST });
  const existing = idempotencyResponses.get(key);
  if (!existing) return null;
  if (existing.signature !== signature) {
    return HttpResponse.json(failure('Idempotency-Key was already used for a different request', 'IDEMPOTENCY_KEY_REUSED', StatusCodes.CONFLICT), { status: StatusCodes.CONFLICT });
  }
  return HttpResponse.json(structuredClone(existing.body) as Record<string, unknown>, {
    status: existing.status,
    headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
  });
}

function storeIdempotentResponse(request: Request, signature: string, status: number, body: unknown): void {
  const key = request.headers.get('Idempotency-Key');
  if (key) idempotencyResponses.set(key, { signature, status, body: structuredClone(body) });
}

function validateShiftInvariants(candidate: { trainerId: string; day: string; startTime: string; endTime: string; status: string; substituteTrainerId?: string }, excludeId?: string) {
  if (!TIME_HHMM_RE.test(candidate.startTime) || !TIME_HHMM_RE.test(candidate.endTime) || candidate.startTime >= candidate.endTime) {
    return HttpResponse.json(failure('End time must be after start time.', 'SCHEDULE.SHIFT.INVALID_TIME_RANGE', StatusCodes.BAD_REQUEST), { status: StatusCodes.BAD_REQUEST });
  }
  if (candidate.substituteTrainerId && candidate.substituteTrainerId === candidate.trainerId) {
    return HttpResponse.json(failure('A trainer cannot substitute for themselves.', 'SCHEDULE.SHIFT.SELF_SUBSTITUTE', StatusCodes.BAD_REQUEST), { status: StatusCodes.BAD_REQUEST });
  }
  const trainer = mockTrainers.find((item) => item.trainerId === candidate.trainerId);
  if (!trainer) return HttpResponse.json(failure('Trainer not found in this branch.', 'SCHEDULE.TRAINER.NOT_FOUND', StatusCodes.NOT_FOUND), { status: StatusCodes.NOT_FOUND });
  if (candidate.substituteTrainerId && !mockTrainers.some((item) => item.trainerId === candidate.substituteTrainerId)) {
    return HttpResponse.json(failure('Substitute trainer not found in this branch.', 'SCHEDULE.SUBSTITUTE.NOT_FOUND', StatusCodes.NOT_FOUND), { status: StatusCodes.NOT_FOUND });
  }
  if (candidate.status === 'Active') {
    const overlap = trainer.shifts.some((s) => s.id !== excludeId && s.status === 'Active' && s.day === candidate.day && s.startTime < candidate.endTime && s.endTime > candidate.startTime);
    if (overlap) return HttpResponse.json(failure('Shift overlaps an existing active shift for this trainer.', 'SCHEDULE.SHIFT.OVERLAP', StatusCodes.CONFLICT), { status: StatusCodes.CONFLICT });
  }
  return null;
}

function applyScenario(request: Request, emptyData?: unknown) {
  const scenario = request.headers.get('x-manager-mock-scenario') as ManagerTrainerScheduleMockScenario | null;
  if (!scenario || !(scenario in MANAGERSCHEDULEMANAGEMENT_MOCK_SCENARIOS)) return null;
  if (scenario === 'ACTIVE') return null;
  if (scenario === 'EMPTY') return HttpResponse.json(success('Schedule fetched', emptyData ?? { trainers: [], kpis: buildMockScheduleKpis([]) }));
  if (scenario === 'SERVER_500') return HttpResponse.json(failure('Mock server failure', 'INTERNAL_ERROR', StatusCodes.INTERNAL_SERVER_ERROR), { status: StatusCodes.INTERNAL_SERVER_ERROR });
  if (scenario === 'UNAUTHORIZED') return HttpResponse.json(failure('Authentication required', 'UNAUTHORIZED', StatusCodes.UNAUTHORIZED), { status: StatusCodes.UNAUTHORIZED });
  if (scenario === 'TIMEOUT' || scenario === 'CANCELLED') return HttpResponse.error();
  if (scenario === 'INVALID') return HttpResponse.json(success('Invalid schedule fixture', { trainers: [{ id: 1 }], kpis: { invalid: true } }));
  if (scenario === 'RETRY') {
    const attempt = (scenarioAttempts.get(scenario) ?? 0) + 1;
    scenarioAttempts.set(scenario, attempt);
    if (attempt === 1) return HttpResponse.json(failure('Temporary schedule outage', 'TEMPORARY_UNAVAILABLE', StatusCodes.SERVICE_UNAVAILABLE), { status: StatusCodes.SERVICE_UNAVAILABLE });
  }
  return null;
}

function recomputeTrainerSummary(trainer: TrainerScheduleSummary): void {
  trainer.totalShiftsPerWeek = trainer.shifts.length;
  trainer.totalHoursPerWeek = Math.round(
    trainer.shifts.reduce((total, shift) => {
      const [startHour, startMinute] = shift.startTime.split(':').map(Number);
      const [endHour, endMinute] = shift.endTime.split(':').map(Number);
      const duration = endHour * 60 + endMinute - (startHour * 60 + startMinute);
      return total + (Number.isFinite(duration) && duration > 0 ? duration / 60 : 0);
    }, 0) * 100,
  ) / 100;
}

/**
 * @description Provides the ManagerTrainerScheduleMockHandlers implementation for the schedule module.
 * @dependencies MSW, ManagerInfrastructureMockApiUrl, leaf schedule URL/constants/fixtures/scenario catalogue/types
 * @edge-case Preserves 201 Created, X-Cache replay headers, 400/404/409 invariants, malformed JSON guards, and cloned payloads.
 */
export function resetManagerTrainerScheduleMockState(): void {
  mockShiftIdCounter = 1000;
  mockTrainers = structuredClone(MOCK_TRAINERS);
  idempotencyResponses.clear();
  scenarioAttempts.clear();
}

export const managerScheduleHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.BASE), ({ request }) => {
    const scenario = applyScenario(request);
    if (scenario) return scenario;
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const rawDay = (url.searchParams.get('day') ?? '').trim();
    const dayFilter = rawDay && rawDay.toLowerCase() !== 'all' ? rawDay : null;
    const trainers = structuredClone(mockTrainers)
      .map((trainer) => ({
        ...trainer,
        shifts: dayFilter ? trainer.shifts.filter((shift) => shift.day === dayFilter) : trainer.shifts,
      }))
      .filter((trainer) => !search || trainer.trainerName.toLowerCase().includes(search) || trainer.trainerRole.toLowerCase().includes(search));
    return HttpResponse.json(success('Schedule fetched', { trainers, kpis: buildMockScheduleKpis(mockTrainers) }));
  }),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.SHIFTS), async ({ request }) => {
    let body: CreateShiftDto;
    try {
      body = (await request.json()) as CreateShiftDto;
    } catch {
      return HttpResponse.json(failure('Malformed JSON payload.', 'SCHEDULE.SHIFT.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST), { status: StatusCodes.BAD_REQUEST });
    }
    const signature = `POST:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayOrConflict(request, signature);
    if (replay) return replay;
    const validationError = validateShiftInvariants(body);
    if (validationError) return validationError;
    const trainer = mockTrainers.find((item) => item.trainerId === body.trainerId)!;
    const shift: TrainerShift = {
      id: `shift-${mockShiftIdCounter++}`,
      trainerId: trainer.trainerId,
      trainerName: trainer.trainerName,
      trainerRole: trainer.trainerRole,
      day: body.day,
      startTime: body.startTime,
      endTime: body.endTime,
      status: body.status,
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.location !== undefined ? { location: body.location } : {}),
      ...(body.substituteTrainerId ? { substituteTrainerId: body.substituteTrainerId } : {}),
    };
    trainer.shifts.push(shift);
    recomputeTrainerSummary(trainer);
    const response = success('Shift created', shift);
    storeIdempotentResponse(request, signature, StatusCodes.CREATED, response);
    return HttpResponse.json(response, { status: StatusCodes.CREATED });
  }),
  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_TRAINER_SCHEDULE_API.SHIFTS}/:id`), async ({ request, params }) => {
    let body: Partial<TrainerShift>;
    try {
      body = (await request.json()) as Partial<TrainerShift>;
    } catch {
      return HttpResponse.json(failure('Malformed JSON payload.', 'SCHEDULE.SHIFT.INVALID_PAYLOAD', StatusCodes.BAD_REQUEST), { status: StatusCodes.BAD_REQUEST });
    }
    const signature = `PATCH:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const replay = replayOrConflict(request, signature);
    if (replay) return replay;
    const sourceTrainer = mockTrainers.find((t) => t.shifts.some((s) => s.id === params.id));
    if (!sourceTrainer) return HttpResponse.json(failure('Shift not found', 'SCHEDULE.SHIFT.NOT_FOUND', StatusCodes.NOT_FOUND), { status: StatusCodes.NOT_FOUND });
    const index = sourceTrainer.shifts.findIndex((s) => s.id === params.id);
    const existing = sourceTrainer.shifts[index]!;
    const merged = {
      ...existing,
      ...body,
      id: existing.id,
      trainerId: body.trainerId ?? existing.trainerId,
      substituteTrainerId: body.substituteTrainerId !== undefined ? (body.substituteTrainerId || undefined) : existing.substituteTrainerId,
    };
    const validationError = validateShiftInvariants(merged, existing.id);
    if (validationError) return validationError;
    const targetTrainer = mockTrainers.find((t) => t.trainerId === merged.trainerId)!;
    const updated: TrainerShift = { ...merged, trainerName: targetTrainer.trainerName, trainerRole: targetTrainer.trainerRole };
    if (targetTrainer.trainerId !== sourceTrainer.trainerId) {
      sourceTrainer.shifts.splice(index, 1);
      targetTrainer.shifts.push(updated);
      recomputeTrainerSummary(sourceTrainer);
    } else {
      sourceTrainer.shifts[index] = updated;
    }
    recomputeTrainerSummary(targetTrainer);
    const response = success('Shift updated', updated);
    storeIdempotentResponse(request, signature, StatusCodes.OK, response);
    return HttpResponse.json(response);
  }),
  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_TRAINER_SCHEDULE_API.SHIFTS}/:id`), ({ request, params }) => {
    const signature = `DELETE:${new URL(request.url).pathname}`;
    const replay = replayOrConflict(request, signature);
    if (replay) return replay;
    for (const trainer of mockTrainers) {
      const before = trainer.shifts.length;
      trainer.shifts = trainer.shifts.filter((shift) => shift.id !== params.id);
      if (trainer.shifts.length === before) continue;
      recomputeTrainerSummary(trainer);
      const response = success('Shift deleted', { id: String(params.id) });
      storeIdempotentResponse(request, signature, StatusCodes.OK, response);
      return HttpResponse.json(response);
    }
    return HttpResponse.json(failure('Shift not found', 'SCHEDULE.SHIFT.NOT_FOUND', StatusCodes.NOT_FOUND), { status: StatusCodes.NOT_FOUND });
  }),
];
