// RESPONSIBILITY: Validated query DTOs for GET /api/v1/admin/sales/store-{orders,summary} (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';

import {
  SALES_STORE_DEFAULTS,
  SALES_STORE_RANGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-constants/admin-sales-store-sales.constants';

import type { SalesStoreRange } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-types/admin-sales-store-sales.types';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function lowerStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class SalesStoreSummaryQueryDto {
  @ApiPropertyOptional({ description: "Branch UUIDv4 or 'all' for all gym branches" })
  @IsOptional()
  @Transform(trimStr)
  @ValidateIf((o: SalesStoreSummaryQueryDto) => Boolean(o.branchId) && o.branchId !== SALES_STORE_DEFAULTS.ALL_BRANCHES_TOKEN)
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: SALES_STORE_RANGES, default: SALES_STORE_DEFAULTS.DEFAULT_RANGE })
  @IsOptional()
  @Transform(lowerStr)
  @IsIn(SALES_STORE_RANGES)
  range?: SalesStoreRange;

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

  @ApiPropertyOptional({ maxLength: SALES_STORE_DEFAULTS.MAX_SEARCH_LEN })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(SALES_STORE_DEFAULTS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class SalesStoreOrdersQueryDto extends SalesStoreSummaryQueryDto {
  @ApiPropertyOptional({ default: SALES_STORE_DEFAULTS.DEFAULT_PAGE, minimum: 1, maximum: SALES_STORE_DEFAULTS.MAX_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SALES_STORE_DEFAULTS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ default: SALES_STORE_DEFAULTS.DEFAULT_LIMIT, minimum: 1, maximum: SALES_STORE_DEFAULTS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SALES_STORE_DEFAULTS.MAX_LIMIT)
  limit?: number;
}
