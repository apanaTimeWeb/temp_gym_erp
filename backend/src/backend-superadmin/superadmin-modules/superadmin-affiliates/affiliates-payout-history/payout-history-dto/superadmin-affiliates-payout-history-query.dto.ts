// RESPONSIBILITY: Validates GET /api/v1/superadmin/affiliates/payout-history query parameters (Rules 3, 28, 37, 116).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  PAYOUT_SORT_COLUMNS,
  PAYOUT_STATUS_FILTERS,
  type PayoutSortKey,
  type PayoutStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO supporting URL-synced search, status filter, stable allowlisted sorting, and pagination (max limit 100). */
export class SuperadminAffiliatePayoutHistoryQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({ description: 'Search by affiliate name, affiliateId, or referenceId' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: PAYOUT_STATUS_FILTERS, default: 'ALL' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(PAYOUT_STATUS_FILTERS)
  status?: PayoutStatusFilter = 'ALL';

  @ApiPropertyOptional({ enum: Object.keys(PAYOUT_SORT_COLUMNS), default: 'paidAt' })
  @Transform(trimString)
  @IsOptional()
  @IsIn(Object.keys(PAYOUT_SORT_COLUMNS))
  sortBy?: PayoutSortKey = 'paidAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
