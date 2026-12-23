// RESPONSIBILITY: Validated DTO for scoped tenant Redis cache flush (Rules 48, 75, 116).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { ArrayMaxSize, ArrayMinSize, IsArray, IsUUID } from 'class-validator';

import { CACHE_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.constants';

/** Mutation payload accepted by POST /api/v1/superadmin/system-ops/infrastructure/redis/flush-tenant. */
export class SuperadminCacheFlushTenantDto {
  @ApiProperty({
    description: 'Active tenant gym UUIDs whose `cache:*:{gymId}:*` keys should be unlinked.',
    type: [String],
    minItems: 1,
    maxItems: CACHE_LIMITS.MAX_FLUSH_TENANT_IDS,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(CACHE_LIMITS.MAX_FLUSH_TENANT_IDS)
  @IsUUID('all', { each: true })
  tenantIds!: string[];
}
