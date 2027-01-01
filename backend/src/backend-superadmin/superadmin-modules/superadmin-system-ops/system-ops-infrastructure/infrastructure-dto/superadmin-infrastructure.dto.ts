// RESPONSIBILITY: Validated query DTO for GET /api/v1/superadmin/system-ops/infrastructure (Rules 48, 75, 116).
// FLOW: QueryController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsEnum, IsIn, IsOptional } from 'class-validator';

import { InfrastructureNodeFilter } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.enums';

/** Query parameters accepted by GET /api/v1/superadmin/system-ops/infrastructure. */
export class SuperadminInfrastructureNodesQueryDto {
  @ApiPropertyOptional({
    enum: InfrastructureNodeFilter,
    description: 'Optional status filter narrowing live probed infrastructure nodes.',
  })
  @IsOptional()
  @IsEnum(InfrastructureNodeFilter)
  statusFilter?: InfrastructureNodeFilter;

  @ApiPropertyOptional({
    enum: ['json', 'rag'],
    default: 'json',
    description: 'Output projection format (json or rag markdown).',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
