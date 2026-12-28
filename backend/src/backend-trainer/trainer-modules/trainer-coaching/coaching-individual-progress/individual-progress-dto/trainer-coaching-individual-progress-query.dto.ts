// RESPONSIBILITY: Validates query params for GET /api/v1/trainer/trainer_progress_tracking/:memberId/entries (Rules 10, 92, 117).
// FLOW: QueryController -> ValidationPipe -> ProgressEntriesQueryDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

import {
  TRAINER_PROGRESS_BOUNDS,
  TRAINER_PROGRESS_SORT_DIRECTIONS,
  TRAINER_PROGRESS_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';

import type {
  TrainerProgressSortDirection,
  TrainerProgressSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';

/** Query DTO supporting pagination, allowlisted sorting, and ?format=rag. */
export class ProgressEntriesQueryDto {
  @ApiPropertyOptional({ default: TRAINER_PROGRESS_BOUNDS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = TRAINER_PROGRESS_BOUNDS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: TRAINER_PROGRESS_BOUNDS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(TRAINER_PROGRESS_BOUNDS.MAX_LIMIT)
  limit: number = TRAINER_PROGRESS_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: TRAINER_PROGRESS_SORT_FIELDS, default: 'date' })
  @IsOptional() @IsIn(TRAINER_PROGRESS_SORT_FIELDS)
  sortBy: TrainerProgressSortField = 'date';

  @ApiPropertyOptional({ enum: TRAINER_PROGRESS_SORT_DIRECTIONS, default: 'desc' })
  @IsOptional() @IsIn(TRAINER_PROGRESS_SORT_DIRECTIONS)
  sortDirection: TrainerProgressSortDirection = 'desc';

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
