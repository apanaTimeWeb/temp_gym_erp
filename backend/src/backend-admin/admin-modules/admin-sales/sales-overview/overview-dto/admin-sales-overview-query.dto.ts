// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/sales/{overview,referral-sources} (Rules 12, 46, 95, 109).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';

import {
  SALES_OVERVIEW_LIMITS,
  SALES_OVERVIEW_PATTERNS,
  SalesOverviewDateRange,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function upperOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

/** Query DTO shared across `GET /admin/sales/overview` and `GET /admin/sales/referral-sources`. */
export class SalesOverviewQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (or ALL for tenant-wide view).' })
  @IsOptional() @Transform(trimOpt) @IsString()
  branchId?: string;

  @ApiPropertyOptional({ enum: SalesOverviewDateRange, default: SalesOverviewDateRange.THIS_MONTH })
  @IsOptional() @Transform(upperOpt) @IsEnum(SalesOverviewDateRange)
  range?: SalesOverviewDateRange = SALES_OVERVIEW_LIMITS.DEFAULT_RANGE;

  @ApiPropertyOptional({ example: '2026-10-01', description: 'Required when range=CUSTOM (YYYY-MM-DD).' })
  @IsOptional() @Transform(trimOpt) @IsString() @Matches(SALES_OVERVIEW_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-10-31', description: 'Required when range=CUSTOM (YYYY-MM-DD).' })
  @IsOptional() @Transform(trimOpt) @IsString() @Matches(SALES_OVERVIEW_PATTERNS.ISO_DATE)
  endDate?: string;

  @ApiPropertyOptional({ example: 'INR', description: 'Optional ISO-4217 currency filter.' })
  @IsOptional() @Transform(upperOpt) @IsString() @Length(3, 3) @Matches(SALES_OVERVIEW_PATTERNS.ISO_CURRENCY)
  currency?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json', description: 'Response format selector.' })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
