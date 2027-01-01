// RESPONSIBILITY: Validated query DTOs for GET /api/v1/admin/reports/members{,/branch-references} (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, ValidateIf } from 'class-validator';

import { MEM_GROWTH_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-constants/admin-sales-membership-growth-report.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class MemGrowthReportQueryDto {
  @ApiProperty({ example: '2026-12-01' })
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from!: string;

  @ApiProperty({ example: '2026-12-31' })
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to!: string;

  @ApiPropertyOptional({ description: "Branch UUIDv4 or 'all' for all gym branches" })
  @IsOptional()
  @Transform(trimStr)
  @ValidateIf((o: MemGrowthReportQueryDto) => Boolean(o.branchId) && o.branchId !== MEM_GROWTH_DEFAULTS.ALL_BRANCHES_TOKEN)
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class MemGrowthBranchRefQueryDto {
  @ApiPropertyOptional({ example: 'reports', maxLength: 40 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(40)
  consumer?: string;
}
