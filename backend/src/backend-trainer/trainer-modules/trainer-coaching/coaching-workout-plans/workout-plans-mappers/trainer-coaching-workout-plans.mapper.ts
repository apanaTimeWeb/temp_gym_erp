// RESPONSIBILITY: Maps TENANT_DB.workout_plans rows to domain models and FE-parity wire DTOs (Rules 56, 82A, 95).
// FLOW: Repository row -> mapRowToDomain -> mapDomainToWire -> Controller response.

import { toWireWorkoutPlanLevel } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-domain/trainer-coaching-workout-plans.domain';

import type {
  RawTrainerAssignedMemberRow,
  RawTrainerWorkoutPlanRow,
  TrainerWorkoutAssignedMemberWireData,
  TrainerWorkoutPlanDbLevel,
  TrainerWorkoutPlanDomain,
  TrainerWorkoutPlanExerciseItem,
  TrainerWorkoutPlanJsonMeta,
  TrainerWorkoutPlanWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';

function readJsonMeta(raw: unknown): TrainerWorkoutPlanJsonMeta {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw as TrainerWorkoutPlanJsonMeta;
}

function readTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function readExercises(raw: unknown): TrainerWorkoutPlanExerciseItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      ...(typeof item.exerciseId === 'string' ? { exerciseId: item.exerciseId } : {}),
      name: typeof item.name === 'string' ? item.name : '',
      sets: typeof item.sets === 'number' && Number.isFinite(item.sets) ? item.sets : 1,
      reps: typeof item.reps === 'string' ? item.reps : String(item.reps ?? '1'),
      weight: typeof item.weight === 'string' ? item.weight : '',
      restTime: typeof item.restTime === 'string' ? item.restTime : '',
      ...(typeof item.day === 'string' ? { day: item.day } : {}),
      sortOrder: typeof item.sortOrder === 'number' && Number.isFinite(item.sortOrder) ? item.sortOrder : idx,
    }))
    .filter((item) => item.name.length > 0);
}

function normalizeDbLevel(raw: string): TrainerWorkoutPlanDbLevel {
  const upper = raw.toUpperCase();
  if (upper === 'INTERMEDIATE' || upper === 'ADVANCED') return upper;
  return 'BEGINNER';
}

/** Converts raw PG row to pure domain object without leaking internal tenant/audit columns. */
export function mapWorkoutPlanRowToDomain(row: RawTrainerWorkoutPlanRow): TrainerWorkoutPlanDomain {
  const meta = readJsonMeta(row.plan_json);
  const levelDb = normalizeDbLevel(row.level);
  const focus = (meta.focus && meta.focus.trim().length > 0 ? meta.focus : row.goal ?? '').trim() || 'General';
  return {
    id: row.id,
    title: row.title,
    levelDb,
    levelWire: toWireWorkoutPlanLevel(levelDb, meta.levelLabel),
    daysCount: Math.max(1, Math.min(7, Number(row.days_count) || 1)),
    exercisesCount: Math.max(0, Number(row.exercises_count) || 0),
    focus,
    duration: row.duration || '45 mins',
    tags: readTags(row.tags),
    goal: meta.goal ?? null,
    startDate: meta.startDate ?? null,
    endDate: meta.endDate ?? null,
    instructions: meta.instructions ?? null,
    assignedMemberId: meta.assignedMemberId ?? null,
    workoutExercises: readExercises(meta.workoutExercises),
    isActive: Boolean(row.is_active),
  };
}

/** Converts domain model to wire DTO matching FE TrainerWorkoutWorkoutSchema 1:1. */
export function mapWorkoutPlanDomainToWire(
  domain: TrainerWorkoutPlanDomain,
): TrainerWorkoutPlanWireData {
  return {
    id: domain.id,
    name: domain.title,
    level: domain.levelWire,
    days: domain.daysCount,
    exercises: domain.exercisesCount,
    focus: domain.focus,
    duration: domain.duration,
    tags: domain.tags,
    ...(domain.goal ? { goal: domain.goal } : {}),
    ...(domain.startDate ? { startDate: domain.startDate } : {}),
    ...(domain.endDate ? { endDate: domain.endDate } : {}),
    ...(domain.instructions ? { instructions: domain.instructions } : {}),
    ...(domain.assignedMemberId ? { assignedMemberId: domain.assignedMemberId } : {}),
    workoutExercises: domain.workoutExercises,
    isActive: domain.isActive,
  };
}

/** Maps raw assigned member row to minimal FE dropdown option { id, name }. */
export function mapAssignedMemberRowToWire(
  row: RawTrainerAssignedMemberRow,
): TrainerWorkoutAssignedMemberWireData {
  return { id: row.id, name: row.full_name };
}
