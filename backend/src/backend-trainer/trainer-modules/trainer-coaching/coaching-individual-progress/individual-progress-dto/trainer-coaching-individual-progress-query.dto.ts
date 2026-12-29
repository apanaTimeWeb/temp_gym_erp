// RESPONSIBILITY: Validates query params for GET /api/v1/trainer/trainer_progress_tracking/:memberId/entries (Rules 10, 92, 117).
// FLOW: QueryController -> ValidationPipe -> ProgressEntriesQueryDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  TRAINER_PROGRESS_BOUNDS,
  TRAINER_PROGRESS_SORT_DIRECTIONS,
  TRAINER_PROGRESS_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';

import type {
  TrainerProgressSortDirection,
  TrainerProgressSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';

/** Query DTO extending canonical PaginationQueryDto with allowlisted sorting and ?format=rag (Rule 94). */
export class ProgressEntriesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: TRAINER_PROGRESS_BOUNDS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(TRAINER_PROGRESS_BOUNDS.MAX_LIMIT)
  override limit: number = TRAINER_PROGRESS_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: TRAINER_PROGRESS_SORT_FIELDS, default: 'date' })
  @IsOptional() @IsIn(TRAINER_PROGRESS_SORT_FIELDS)
  sortBy: TrainerProgressSortField = 'date';

  @ApiPropertyOptional({ enum: TRAINER_PROGRESS_SORT_DIRECTIONS, default: 'desc' })
  @IsOptional() @IsIn(TRAINER_PROGRESS_SORT_DIRECTIONS)
  sortDirection: TrainerProgressSortDirection = 'desc';
}
