// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/hr/payrolls (Rules 12, 46, 94, 95, 117).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  PAYROLL_LIMITS,
  PAYROLL_SORT_COLUMN_MAP,
  PayrollStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';

import type {
  PayrollSortDirection,
  PayrollSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';

const SORT_KEYS = Object.keys(PAYROLL_SORT_COLUMN_MAP) as PayrollSortKey[];

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class AdminPayrollsListQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: PAYROLL_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYROLL_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: PAYROLL_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYROLL_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ description: 'Optional month in YYYY-MM format (or "ALL").' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(16)
  month?: string;

  @ApiPropertyOptional({ enum: PayrollStatusFilter, default: PayrollStatusFilter.ALL })
  @IsOptional() @IsEnum(PayrollStatusFilter)
  status?: PayrollStatusFilter;

  @ApiPropertyOptional({ description: 'Optional branch UUID scoped to caller gym (or "ALL").' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ maxLength: PAYROLL_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(PAYROLL_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'month' })
  @IsOptional() @IsIn(SORT_KEYS)
  sortKey?: PayrollSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: PayrollSortDirection;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
