// RESPONSIBILITY: Validates optional POST /api/v1/auth/exit-ghost-login request body (Rules 15, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> AuthGhostRestoreRequestDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Optional audit metadata body for ghost-session restoration endpoint. */
export class AuthGhostRestoreRequestDto {
  @ApiPropertyOptional({
    description: 'Optional client-supplied exit reason for future Wave 2 audit trail.',
    maxLength: 200,
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string;
}
