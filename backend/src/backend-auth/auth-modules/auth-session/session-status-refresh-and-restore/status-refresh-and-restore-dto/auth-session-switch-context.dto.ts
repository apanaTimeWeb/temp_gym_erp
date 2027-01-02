// RESPONSIBILITY: Validates POST /api/v1/auth/switch-context payload for multi-gym/branch switching (Rules 26, 72).
// FLOW: AuthSessionCommandController -> ValidationPipe -> AuthSessionOrchestratorService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsUUID } from 'class-validator';

/** Request body identifying the target gym and/or branch context to switch into. */
export class AuthSessionSwitchContextDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Target gym UUID where the caller holds an active membership.' })
  @IsOptional()
  @IsUUID()
  gymId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Target active branch UUID assigned to the caller within the gym.' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
