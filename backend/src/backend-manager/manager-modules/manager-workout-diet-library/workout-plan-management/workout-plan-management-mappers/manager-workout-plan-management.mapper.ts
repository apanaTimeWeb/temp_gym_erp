// RESPONSIBILITY: Pure entity-to-wire mapper for workout-plan-management (Rule 34).
import type { WorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';
import type {
  WorkoutDayWire,
  WorkoutWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';

/** Maps WorkoutPlanEntity to FE-matching WorkoutWire without leaking internal tenant IDs. */
export function toWorkoutWire(entity: WorkoutPlanEntity): WorkoutWire {
  const storedDays = entity.planJson?.days;
  const days: number | WorkoutDayWire[] =
    Array.isArray(storedDays) && storedDays.length > 0
      ? (storedDays as WorkoutDayWire[])
      : entity.daysCount;
  const tags = Array.isArray(entity.tags) ? entity.tags.filter((t): t is string => typeof t === 'string') : [];
  return {
    id: entity.id,
    name: entity.title,
    level: entity.level,
    days,
    exercises: entity.exercisesCount,
    focus: entity.goal ?? '',
    duration: entity.duration,
    tags,
    isActive: entity.isActive,
  };
}
