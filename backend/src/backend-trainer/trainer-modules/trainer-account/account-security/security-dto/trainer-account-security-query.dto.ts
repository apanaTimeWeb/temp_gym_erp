// RESPONSIBILITY: Validates query parameters for GET /api/v1/trainer/trainer_profile/security incl. ?format=rag (Rules 3, 12, 117).
// FLOW: QueryController -> ValidationPipe -> TrainerAccountSecurityFormatQueryDto -> QueryService / RAG interceptor.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Query DTO supporting canonical JSON and universal Markdown RAG projection (Rule 117). */
export class TrainerAccountSecurityFormatQueryDto {
  @ApiPropertyOptional({
    enum: ['json', 'rag'],
    default: 'json',
    description: 'Response projection format: json (default envelope) or rag (PII-masked markdown).',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
