// RESPONSIBILITY: Validates query params for GET /api/v1/trainer/trainer_workout/exercises (Rules 3, 17, 94, 117).
// FLOW: QueryController -> ValidationPipe -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  TRAINER_EXERCISE_BOUNDS,
  TRAINER_EXERCISE_SORT_DIRECTIONS,
  TRAINER_EXERCISE_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';

import type {
  TrainerExerciseSortDirection,
  TrainerExerciseSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';

/** Query DTO matching FE exercise browse search, category, sort, pagination, and RAG params 1:1. */
export class TrainerExerciseListQueryDto {
  @ApiPropertyOptional({ default: TRAINER_EXERCISE_BOUNDS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = TRAINER_EXERCISE_BOUNDS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: TRAINER_EXERCISE_BOUNDS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(TRAINER_EXERCISE_BOUNDS.MAX_LIMIT)
  limit: number = TRAINER_EXERCISE_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.MAX_SEARCH_LENGTH })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ default: 'All', maxLength: TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX)
  category: string = 'All';

  @ApiPropertyOptional({ enum: TRAINER_EXERCISE_SORT_FIELDS, default: 'name' })
  @IsOptional() @IsIn(TRAINER_EXERCISE_SORT_FIELDS)
  sortBy: TrainerExerciseSortField = 'name';

  @ApiPropertyOptional({ enum: TRAINER_EXERCISE_SORT_DIRECTIONS, default: 'asc' })
  @IsOptional() @IsIn(TRAINER_EXERCISE_SORT_DIRECTIONS)
  sortDirection: TrainerExerciseSortDirection = 'asc';

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
