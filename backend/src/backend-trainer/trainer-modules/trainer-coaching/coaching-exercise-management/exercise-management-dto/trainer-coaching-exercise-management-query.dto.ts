// RESPONSIBILITY: Validates query params for GET /api/v1/trainer/trainer_workout/exercises (Rules 3, 17, 94, 117).
// FLOW: QueryController -> ValidationPipe -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  TRAINER_EXERCISE_BOUNDS,
  TRAINER_EXERCISE_SORT_DIRECTIONS,
  TRAINER_EXERCISE_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';

import type {
  TrainerExerciseSortDirection,
  TrainerExerciseSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';

const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Query DTO extending canonical PaginationQueryDto with search, category filter, and allowlisted sort (Rule 94). */
export class TrainerExerciseListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: TRAINER_EXERCISE_BOUNDS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(TRAINER_EXERCISE_BOUNDS.MAX_LIMIT)
  override limit: number = TRAINER_EXERCISE_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ default: 'All', maxLength: TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX)
  category: string = 'All';

  @ApiPropertyOptional({ enum: TRAINER_EXERCISE_SORT_FIELDS, default: 'name' })
  @IsOptional() @IsIn(TRAINER_EXERCISE_SORT_FIELDS)
  sortBy: TrainerExerciseSortField = 'name';

  @ApiPropertyOptional({ enum: TRAINER_EXERCISE_SORT_DIRECTIONS, default: 'asc' })
  @IsOptional() @IsIn(TRAINER_EXERCISE_SORT_DIRECTIONS)
  sortDirection: TrainerExerciseSortDirection = 'asc';
}
