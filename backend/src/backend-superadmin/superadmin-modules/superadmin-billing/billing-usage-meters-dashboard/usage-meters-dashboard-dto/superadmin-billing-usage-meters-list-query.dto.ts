// RESPONSIBILITY: Validates query params for GET /superadmin/usage-meters (Rules 10, 46, 94, 117).
// FLOW: HTTP Query -> GlobalValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  SUPERADMIN_USAGE_METERS_LIMITS,
  USAGE_METER_DATE_RANGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-constants/superadmin-billing-usage-meters-dashboard.constants';

import type { UsageMeterDateRange } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function cleanOpt(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Query DTO matching FE usageMetersApi.fetchUsageMeters params strictly. */
export class SuperadminUsageMetersListQueryDto {
  @ApiPropertyOptional({ enum: USAGE_METER_DATE_RANGES, default: 'this_month' })
  @IsOptional()
  @Transform(({ value }) => cleanOpt(value))
  @IsIn(USAGE_METER_DATE_RANGES)
  range?: UsageMeterDateRange;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Transform(({ value }) => cleanOpt(value))
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'from must use YYYY-MM-DD format.' })
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Transform(({ value }) => cleanOpt(value))
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'to must use YYYY-MM-DD format.' })
  to?: string;

  @ApiPropertyOptional({ minimum: 1, default: SUPERADMIN_USAGE_METERS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = SUPERADMIN_USAGE_METERS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: SUPERADMIN_USAGE_METERS_LIMITS.MAX_LIMIT,
    default: SUPERADMIN_USAGE_METERS_LIMITS.DEFAULT_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_USAGE_METERS_LIMITS.MAX_LIMIT)
  limit: number = SUPERADMIN_USAGE_METERS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanOpt(value);
    return typeof cleaned === 'string' ? cleaned.toLowerCase() : cleaned;
  })
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
