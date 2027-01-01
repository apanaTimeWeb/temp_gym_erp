// RESPONSIBILITY: Validates format query param for GET /api/v1/trainer/trainer_members/notes-members (Rules 3, 117).
// FLOW: QueryController -> ValidationPipe -> FormatQueryDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Supports canonical JSON and Markdown RAG projection (Rule 117). */
export class TrainerNotesFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
