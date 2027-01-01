// RESPONSIBILITY: Validates query parameters for GET /api/v1/trainer/profile including ?format=rag (Rules 3, 37, 117).
// FLOW: HTTP query string -> GlobalValidationPipe -> TrainerAccountPersonalProfileQueryDto -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Query DTO supporting standard JSON envelope or token-optimized RAG markdown projection (Rule 117). */
export class TrainerAccountPersonalProfileQueryDto {
  /** Output projection format: json (canonical ApiResponse envelope) or rag (markdown). */
  @ApiPropertyOptional({
    description: 'Output projection format (json or rag markdown)',
    enum: ['json', 'rag'],
    default: 'json',
    example: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format: 'json' | 'rag' = 'json';
}
