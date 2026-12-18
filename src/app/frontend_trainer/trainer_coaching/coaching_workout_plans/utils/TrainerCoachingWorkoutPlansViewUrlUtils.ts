// RESPONSIBILITY: Validates Workout screen-view query state from the current `view` parameter.
import { TRAINER_WORKOUT_SCREEN_VIEW_VALUES, TRAINER_WORKOUT_VIEW_QUERY_PARAM } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/TrainerCoachingWorkoutPlansConstants';
import type { TrainerWorkoutScreenView } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingCoachingWorkoutPlansAuxiliaryTypes';

export const TRAINER_WORKOUT_SCREEN_VIEWS = TRAINER_WORKOUT_SCREEN_VIEW_VALUES;

export function isTrainerWorkoutScreenView(value: string | null): value is TrainerWorkoutScreenView {
  return value !== null && (TRAINER_WORKOUT_SCREEN_VIEWS as readonly string[]).includes(value);
}

export function resolveTrainerWorkoutScreenView(params: URLSearchParams): TrainerWorkoutScreenView {
  const requestedView = params.get(TRAINER_WORKOUT_VIEW_QUERY_PARAM);
  if (isTrainerWorkoutScreenView(requestedView)) return requestedView;
  return 'plans';
}

/** Returns a normalized query string when invalid screen state needs cleanup; otherwise returns null. */
export function canonicalizeTrainerWorkoutViewParams(params: URLSearchParams): string | null {
  const original = params.toString();
  const normalized = new URLSearchParams(original);
  const legacyTab = params.get('tab');
  normalized.delete('tab');
  let rawView = normalized.get(TRAINER_WORKOUT_VIEW_QUERY_PARAM);
  if (!rawView && legacyTab && isTrainerWorkoutScreenView(legacyTab)) {
    rawView = legacyTab;
    normalized.set(TRAINER_WORKOUT_VIEW_QUERY_PARAM, legacyTab);
  }
  const canonicalView = isTrainerWorkoutScreenView(rawView) ? rawView : null;

  if (rawView !== null && !isTrainerWorkoutScreenView(rawView)) normalized.delete(TRAINER_WORKOUT_VIEW_QUERY_PARAM);
  if (canonicalView && rawView !== null) normalized.set(TRAINER_WORKOUT_VIEW_QUERY_PARAM, canonicalView);

  const result = normalized.toString();
  return result === original ? null : result;
}

export type { TrainerWorkoutScreenView } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingCoachingWorkoutPlansAuxiliaryTypes';
