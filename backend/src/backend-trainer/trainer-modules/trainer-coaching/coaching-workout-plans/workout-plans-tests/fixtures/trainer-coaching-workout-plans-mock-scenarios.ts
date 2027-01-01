// RESPONSIBILITY: Canonical 8-state mock catalog for offline workout plans testing (Rule 11, 14-Gate Freeze #9).
// FLOW: Unit tests / standalone harness -> 8 canonical ApiResponse<T> envelopes using HttpStatus enums.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_WORKOUT_PLAN_ERROR_CODES,
  TRAINER_WORKOUT_PLAN_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';

import type { TrainerWorkoutPlanListWireData } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';

export const WORKOUT_PLANS_FIXTURE_REQUEST_ID = '00000000-0000-4000-8000-000000000701';

export const WORKOUT_PLANS_ACTIVE_DATA: TrainerWorkoutPlanListWireData = {
  workouts: [
    {
      id: '00000000-0000-4000-8000-000000000711',
      name: 'Full Body Fundamentals',
      level: 'Beginner',
      days: 3,
      exercises: 2,
      focus: 'Strength',
      duration: '45 mins',
      tags: ['Full Body', 'Beginner'],
      goal: 'Build foundational strength.',
      workoutExercises: [
        { name: 'Leg Press', sets: 3, reps: '10-12', weight: '', restTime: '60s', sortOrder: 0 },
        { name: 'Lat Pulldown', sets: 3, reps: '10-12', weight: '', restTime: '60s', sortOrder: 1 },
      ],
      isActive: true,
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
  sortBy: 'name',
  sortDirection: 'asc',
};

export const WORKOUT_PLANS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: TRAINER_WORKOUT_PLAN_MESSAGES.LIST_LOADED,
      data: WORKOUT_PLANS_ACTIVE_DATA,
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: TRAINER_WORKOUT_PLAN_MESSAGES.LIST_LOADED,
      data: { workouts: [], total: 0, page: 1, limit: 10, sortBy: 'name', sortDirection: 'asc' },
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: TRAINER_WORKOUT_PLAN_MESSAGES.UNAUTHENTICATED,
      data: null,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: TRAINER_WORKOUT_PLAN_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: TRAINER_WORKOUT_PLAN_MESSAGES.MEMBER_NOT_ASSIGNED,
      data: null,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: TRAINER_WORKOUT_PLAN_ERROR_CODES.MEMBER_NOT_ASSIGNED,
      statusCode: HttpStatus.FORBIDDEN,
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: TRAINER_WORKOUT_PLAN_MESSAGES.NOT_FOUND,
      data: null,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: TRAINER_WORKOUT_PLAN_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Validation failed.',
      data: null,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
      validationErrors: [{ field: 'days', message: 'days must not be greater than 7' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'An unexpected error occurred.',
      data: null,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Request timed out.',
      data: null,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: WORKOUT_PLANS_FIXTURE_REQUEST_ID,
    },
  },
} as const;
