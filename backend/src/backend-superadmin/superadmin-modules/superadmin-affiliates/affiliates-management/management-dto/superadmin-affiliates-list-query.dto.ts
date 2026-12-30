// RESPONSIBILITY: Validates GET /api/v1/superadmin/affiliates filter/sort/pagination query params (Rules 3, 28, 37, 116).
// FLOW: HTTP query string -> GlobalValidationPipe -> SuperadminAffiliateListQueryDto -> Orchestrator.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  AFFILIATE_SORT_COLUMNS,
  AFFILIATE_STATUS_FILTERS,
  type AffiliateSortKey,
  type AffiliateStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO supporting URL-synced filters, stable allowlisted sorting, and pagination (max limit 100). */
export class SuperadminAffiliateListQueryDto {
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

  @ApiPropertyOptional({
    description: 'Case-insensitive search across name, email, or referralCode',
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: AFFILIATE_STATUS_FILTERS, default: 'ALL' })
  @Transform(trimString)
  @IsOptional()
  @IsIn(AFFILIATE_STATUS_FILTERS)
  status?: AffiliateStatusFilter = 'ALL';

  @ApiPropertyOptional({ description: 'Inclusive start date YYYY-MM-DD', example: '2026-01-01' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive end date YYYY-MM-DD', example: '2026-12-31' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({ enum: Object.keys(AFFILIATE_SORT_COLUMNS), default: 'createdAt' })
  @Transform(trimString)
  @IsOptional()
  @IsIn(Object.keys(AFFILIATE_SORT_COLUMNS))
  sortBy?: AffiliateSortKey = 'createdAt';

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
