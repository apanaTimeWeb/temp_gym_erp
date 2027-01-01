// RESPONSIBILITY: Validates query parameters for GET /api/v1/manager/profile (?format=json|rag) (Rule 117).
// FLOW: GET /api/v1/manager/profile -> GlobalValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Format-only query DTO for profile read endpoint. */
export class ManagerProfileFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
