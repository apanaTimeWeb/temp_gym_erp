// RESPONSIBILITY: Validates query params for GET /api/v1/trainer/trainer_library/diet-plans (Rules 10, 46, 92, 117).
// FLOW: QueryController -> ValidationPipe -> TrainerDietListQueryDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  TRAINER_DIET_BOUNDS,
  TRAINER_DIET_SORT_DIRECTIONS,
  TRAINER_DIET_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';

import type {
  TrainerDietSortDirection,
  TrainerDietSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

/** Query DTO extending canonical PaginationQueryDto with search, goal filter, and allowlisted sort (Rule 94). */
export class TrainerDietListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: TRAINER_DIET_BOUNDS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(TRAINER_DIET_BOUNDS.MAX_LIMIT)
  override limit: number = TRAINER_DIET_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional() @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString() @MaxLength(TRAINER_DIET_BOUNDS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ default: 'All' }) @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString() @MaxLength(TRAINER_DIET_BOUNDS.GOAL_MAX)
  goal: string = 'All';

  @ApiPropertyOptional({ enum: TRAINER_DIET_SORT_FIELDS, default: 'name' })
  @IsOptional() @IsIn(TRAINER_DIET_SORT_FIELDS)
  sortBy: TrainerDietSortField = 'name';

  @ApiPropertyOptional({ enum: TRAINER_DIET_SORT_DIRECTIONS, default: 'asc' })
  @IsOptional() @IsIn(TRAINER_DIET_SORT_DIRECTIONS)
  sortDirection: TrainerDietSortDirection = 'asc';
}
