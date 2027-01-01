// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/sales/all-memberships (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';

import {
  SALES_MEMBERSHIPS_DEFAULTS,
  SALES_MEMBERSHIPS_FILTERS,
  SALES_MEMBERSHIPS_RANGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-constants/admin-sales-memberships.constants';

import type {
  SalesMembershipsFilter,
  SalesMembershipsRange,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-types/admin-sales-memberships.types';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function lowerStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class SalesMembershipsQueryDto {
  @ApiPropertyOptional({ default: SALES_MEMBERSHIPS_DEFAULTS.DEFAULT_PAGE, minimum: 1, maximum: SALES_MEMBERSHIPS_DEFAULTS.MAX_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SALES_MEMBERSHIPS_DEFAULTS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ default: SALES_MEMBERSHIPS_DEFAULTS.DEFAULT_LIMIT, minimum: 1, maximum: SALES_MEMBERSHIPS_DEFAULTS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SALES_MEMBERSHIPS_DEFAULTS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ description: "Branch UUIDv4 or 'all' for all gym branches" })
  @IsOptional()
  @Transform(trimStr)
  @ValidateIf((o: SalesMembershipsQueryDto) => Boolean(o.branchId) && o.branchId !== SALES_MEMBERSHIPS_DEFAULTS.ALL_BRANCHES_TOKEN)
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: SALES_MEMBERSHIPS_RANGES, default: SALES_MEMBERSHIPS_DEFAULTS.DEFAULT_RANGE })
  @IsOptional()
  @Transform(lowerStr)
  @IsIn(SALES_MEMBERSHIPS_RANGES)
  range?: SalesMembershipsRange;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  endDate?: string;

  @ApiPropertyOptional({ enum: SALES_MEMBERSHIPS_FILTERS, default: 'all' })
  @IsOptional()
  @Transform(lowerStr)
  @IsIn(SALES_MEMBERSHIPS_FILTERS)
  membershipFilter?: SalesMembershipsFilter;

  @ApiPropertyOptional({ maxLength: SALES_MEMBERSHIPS_DEFAULTS.MAX_SEARCH_LEN })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(SALES_MEMBERSHIPS_DEFAULTS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
