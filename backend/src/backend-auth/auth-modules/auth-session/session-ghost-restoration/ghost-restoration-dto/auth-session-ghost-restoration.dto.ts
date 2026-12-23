// RESPONSIBILITY: Validates optional POST /api/v1/auth/exit-ghost-login request body (Rules 15, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> AuthGhostRestoreRequestDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Optional audit metadata body for ghost-session restoration endpoint. */
export class AuthGhostRestoreRequestDto {
  @ApiPropertyOptional({
    description: 'Optional client-supplied exit reason for future Wave 2 audit trail.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string;
}
