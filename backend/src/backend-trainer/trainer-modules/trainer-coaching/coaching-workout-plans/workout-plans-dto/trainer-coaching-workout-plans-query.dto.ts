// RESPONSIBILITY: Validates query parameters for GET /api/v1/trainer/trainer_workout/workouts (Rules 10, 46, 59, 92, 117).
// FLOW: QueryController -> ValidationPipe -> TrainerWorkoutPlanListQueryDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  TRAINER_WORKOUT_PLAN_BOUNDS,
  TRAINER_WORKOUT_PLAN_SORT_DIRECTIONS,
  TRAINER_WORKOUT_PLAN_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';

import type {
  TrainerWorkoutPlanSortDirection,
  TrainerWorkoutPlanSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';

/** Query DTO supporting search, category filtering, allowlisted sorting, pagination, and ?format=rag. */
export class TrainerWorkoutPlanListQueryDto {
  @ApiPropertyOptional({ default: TRAINER_WORKOUT_PLAN_BOUNDS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = TRAINER_WORKOUT_PLAN_BOUNDS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: TRAINER_WORKOUT_PLAN_BOUNDS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(TRAINER_WORKOUT_PLAN_BOUNDS.MAX_LIMIT)
  limit: number = TRAINER_WORKOUT_PLAN_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Case-insensitive search across title or focus.' })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString() @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ default: 'All', description: 'Filter by focus or tag, or All.' })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString() @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.MAX_CATEGORY_LENGTH)
  category: string = 'All';

  @ApiPropertyOptional({ enum: TRAINER_WORKOUT_PLAN_SORT_FIELDS, default: 'name' })
  @IsOptional() @IsIn(TRAINER_WORKOUT_PLAN_SORT_FIELDS)
  sortBy: TrainerWorkoutPlanSortField = 'name';

  @ApiPropertyOptional({ enum: TRAINER_WORKOUT_PLAN_SORT_DIRECTIONS, default: 'asc' })
  @IsOptional() @IsIn(TRAINER_WORKOUT_PLAN_SORT_DIRECTIONS)
  sortDirection: TrainerWorkoutPlanSortDirection = 'asc';

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
