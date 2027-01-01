// RESPONSIBILITY: Validated query DTOs for earnings overview, KPIs, pending payouts & history (Rules 10, 94, 117).
// FLOW: HTTP Query Params -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  TRAINER_EARNINGS_MAX_SEARCH_LEN,
  TRAINER_EARNINGS_SORT_DIRECTIONS,
  TRAINER_EARNINGS_SORT_FIELDS,
  TRAINER_EARNINGS_STATUS_FILTERS,
  TRAINER_EARNINGS_TYPE_FILTERS,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

import type {
  TrainerEarningsSortDirection,
  TrainerEarningsSortField,
  TrainerEarningsStatusFilter,
  TrainerEarningsTypeFilter,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

/** Paginated earnings ledger query DTO extending central PaginationQueryDto (Rule 94). */
export class TrainerEarningsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  range?: string;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  endDate?: string;

  @ApiPropertyOptional({ maxLength: TRAINER_EARNINGS_MAX_SEARCH_LEN })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(TRAINER_EARNINGS_MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: TRAINER_EARNINGS_STATUS_FILTERS, default: 'ALL' })
  @IsOptional()
  @IsIn(TRAINER_EARNINGS_STATUS_FILTERS)
  status?: TrainerEarningsStatusFilter;

  @ApiPropertyOptional({ enum: TRAINER_EARNINGS_TYPE_FILTERS, default: 'ALL' })
  @IsOptional()
  @IsIn(TRAINER_EARNINGS_TYPE_FILTERS)
  type?: TrainerEarningsTypeFilter;

  @ApiPropertyOptional({ enum: TRAINER_EARNINGS_SORT_FIELDS, default: 'date' })
  @IsOptional()
  @IsIn(TRAINER_EARNINGS_SORT_FIELDS)
  sortBy?: TrainerEarningsSortField;

  @ApiPropertyOptional({ enum: TRAINER_EARNINGS_SORT_DIRECTIONS, default: 'desc' })
  @IsOptional()
  @IsIn(TRAINER_EARNINGS_SORT_DIRECTIONS)
  sortDirection?: TrainerEarningsSortDirection;
}

/** Simple format-only query DTO for KPI/pending endpoints supporting ?format=rag. */
export class TrainerEarningsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format: 'json' | 'rag' = 'json';
}
