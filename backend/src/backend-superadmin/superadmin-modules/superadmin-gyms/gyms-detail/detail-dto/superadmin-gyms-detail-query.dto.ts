// RESPONSIBILITY: Validates GET /api/v1/superadmin/gym-detail/business-overview query params (Rules 15, 117).
// FLOW: HTTP query -> GlobalValidationPipe -> SuperadminGymDetailQueryDto.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsUUID } from 'class-validator';

/** Query DTO requiring valid UUID gymId and optional format=rag flag. */
export class SuperadminGymDetailQueryDto {
  @ApiProperty({ format: 'uuid', description: 'Target platform_gyms UUID identifier' })
  @IsUUID()
  gymId!: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
