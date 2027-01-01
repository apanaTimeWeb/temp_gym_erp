// RESPONSIBILITY: Validated query DTOs for finance-payouts-management GET endpoints (Rules 12, 46, 94, 95, 117).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  PAYOUT_SORT_COLUMN_MAP,
  PAYOUTS_LIMITS,
  PayoutStatusFilter,
  PNL_SORT_KEYS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';

import type {
  PayoutSortDirection,
  PayoutSortKey,
  PnlSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';

const PAYOUT_SORT_KEYS = Object.keys(PAYOUT_SORT_COLUMN_MAP) as PayoutSortKey[];

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

class BasePayoutFilterQueryDto {
  @ApiPropertyOptional({ description: 'Optional month filter in YYYY-MM format (or "ALL").' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(16)
  month?: string;

  @ApiPropertyOptional({ description: 'Optional branch UUID scoped to caller gym (or "ALL").' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ description: 'Legacy FE branch UUID alias (NEVER overrides verified JWT gymId).' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(64)
  gymId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class AdminPayoutsListQueryDto extends BasePayoutFilterQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: PAYOUTS_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYOUTS_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: PAYOUTS_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYOUTS_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: PayoutStatusFilter, default: PayoutStatusFilter.ALL })
  @IsOptional() @IsEnum(PayoutStatusFilter)
  status?: PayoutStatusFilter;

  @ApiPropertyOptional({ enum: PAYOUT_SORT_KEYS, default: 'month' })
  @IsOptional() @IsIn(PAYOUT_SORT_KEYS)
  sortKey?: PayoutSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: PayoutSortDirection;
}

export class AdminPayoutsPnlQueryDto extends BasePayoutFilterQueryDto {
  @ApiPropertyOptional({ enum: PNL_SORT_KEYS, default: 'netProfit' })
  @IsOptional() @IsIn(PNL_SORT_KEYS)
  sortKey?: PnlSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: PayoutSortDirection;
}

export class AdminPayoutsKpisQueryDto extends BasePayoutFilterQueryDto {}
