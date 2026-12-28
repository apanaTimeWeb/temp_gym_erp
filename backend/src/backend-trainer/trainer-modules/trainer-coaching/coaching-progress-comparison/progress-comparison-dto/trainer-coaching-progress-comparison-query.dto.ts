// RESPONSIBILITY: Validates query params for GET /api/v1/trainer/trainer_progress_comparison/snapshots (Rules 10, 117).
// FLOW: QueryController -> ValidationPipe -> ComparisonSnapshotsQueryDto.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Query DTO accepting comma-separated member UUIDs and optional ?format=rag. */
export class ComparisonSnapshotsQueryDto {
  @ApiProperty({ description: 'Comma-separated assigned member UUIDs (1..10).' })
  @IsString()
  @MinLength(36)
  @MaxLength(500)
  memberIds!: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
