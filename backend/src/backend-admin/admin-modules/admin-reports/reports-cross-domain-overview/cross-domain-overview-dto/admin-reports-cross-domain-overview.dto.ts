// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/reports/cross-domain/overview (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min, ValidateIf } from 'class-validator';

import { CROSS_DOMAIN_DEFAULTS } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-constants/admin-reports-cross-domain-overview.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class CrossDomainOverviewQueryDto {
  @ApiPropertyOptional({ minimum: CROSS_DOMAIN_DEFAULTS.MIN_MONTHS, maximum: CROSS_DOMAIN_DEFAULTS.MAX_MONTHS, default: CROSS_DOMAIN_DEFAULTS.DEFAULT_MONTHS })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(CROSS_DOMAIN_DEFAULTS.MIN_MONTHS)
  @Max(CROSS_DOMAIN_DEFAULTS.MAX_MONTHS)
  months?: number;

  @ApiPropertyOptional({ description: "Branch UUIDv4 or 'all' for all gym branches" })
  @IsOptional()
  @Transform(trimStr)
  @ValidateIf((o: CrossDomainOverviewQueryDto) => Boolean(o.branchId) && o.branchId !== CROSS_DOMAIN_DEFAULTS.ALL_BRANCHES_TOKEN)
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
