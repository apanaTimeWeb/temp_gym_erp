// RESPONSIBILITY: Validates GET /api/v1/superadmin/audit-logs query parameters (Rules 3, 28, 37, 94).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  GLOBAL_AUDIT_ACTOR_TYPE_FILTERS,
  GLOBAL_AUDIT_PAGINATION,
  GLOBAL_AUDIT_SEVERITY_FILTERS,
  type GlobalAuditActorTypeFilter,
  type GlobalAuditSeverityFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-constants/superadmin-audit-compliance-global-audit-overview.constants';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO matching frontend useSuperadminAuditComplianceGlobalAuditOverviewData parameters 1:1. */
export class SuperadminGlobalAuditQueryDto {
  @ApiPropertyOptional({ default: GLOBAL_AUDIT_PAGINATION.DEFAULT_PAGE, minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = GLOBAL_AUDIT_PAGINATION.DEFAULT_PAGE;

  @ApiPropertyOptional({
    default: GLOBAL_AUDIT_PAGINATION.DEFAULT_LIMIT,
    minimum: 1,
    maximum: GLOBAL_AUDIT_PAGINATION.MAX_LIMIT,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(GLOBAL_AUDIT_PAGINATION.MAX_LIMIT)
  limit?: number = GLOBAL_AUDIT_PAGINATION.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Search action, actor, resource, entityId, or gym name' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ enum: GLOBAL_AUDIT_SEVERITY_FILTERS, default: 'ALL' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(GLOBAL_AUDIT_SEVERITY_FILTERS)
  severity?: GlobalAuditSeverityFilter = 'ALL';

  @ApiPropertyOptional({ enum: GLOBAL_AUDIT_ACTOR_TYPE_FILTERS, default: 'ALL' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(GLOBAL_AUDIT_ACTOR_TYPE_FILTERS)
  actorType?: GlobalAuditActorTypeFilter = 'ALL';

  @ApiPropertyOptional({
    enum: ['json', 'rag'],
    default: 'json',
    description: 'Output projection format (json or rag markdown)',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
