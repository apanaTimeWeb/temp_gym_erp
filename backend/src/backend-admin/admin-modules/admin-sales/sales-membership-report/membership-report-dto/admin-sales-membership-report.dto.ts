// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/sales/membership-report (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, ValidateIf } from 'class-validator';

import {
  SALES_MEM_REPORT_DEFAULTS,
  SALES_MEM_REPORT_RANGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';

import type { SalesMemReportRange } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-types/admin-sales-membership-report.types';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function lowerStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class SalesMemReportQueryDto {
  @ApiPropertyOptional({ description: "Branch UUIDv4 or 'all' for all gym branches" })
  @IsOptional()
  @Transform(trimStr)
  @ValidateIf((o: SalesMemReportQueryDto) => Boolean(o.branchId) && o.branchId !== SALES_MEM_REPORT_DEFAULTS.ALL_BRANCHES_TOKEN)
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: SALES_MEM_REPORT_RANGES, default: SALES_MEM_REPORT_DEFAULTS.DEFAULT_RANGE })
  @IsOptional()
  @Transform(lowerStr)
  @IsIn(SALES_MEM_REPORT_RANGES)
  range?: SalesMemReportRange;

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

  @ApiPropertyOptional({ maxLength: SALES_MEM_REPORT_DEFAULTS.MAX_SEARCH_LEN })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(SALES_MEM_REPORT_DEFAULTS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
