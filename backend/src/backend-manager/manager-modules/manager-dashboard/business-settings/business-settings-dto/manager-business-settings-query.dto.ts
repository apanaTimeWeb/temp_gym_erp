// RESPONSIBILITY: Validates query parameter for GET /api/v1/manager/settings (?format=json|rag) (Rule 117).
// FLOW: GET /api/v1/manager/settings -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Format-only query DTO for business settings read endpoint. */
export class BusinessSettingsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
