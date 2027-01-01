// RESPONSIBILITY: Validated query and body DTOs for GET /api/v1/admin/usage and POST /api/v1/admin/usage/upgrade-request.
// FLOW: HTTP Query/Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> Controllers.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class UsageAnalyticsQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class RequestUsageUpgradeDto {
  @ApiProperty({ example: 'PRO', description: 'STARTER | GROWTH | PRO | ENTERPRISE (accepts TitleCase aliases)' })
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(24)
  planName!: string;
}
