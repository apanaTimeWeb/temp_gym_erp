// RESPONSIBILITY: Validated query DTO supporting optional ?format=json|rag on GET /summary (Rules 48, 117).
// FLOW: QueryController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Query parameters accepted by GET /api/v1/superadmin/system-ops/summary. */
export class SuperadminOverviewSummaryQueryDto {
  @ApiPropertyOptional({
    description: 'Output projection format (json or rag markdown).',
    enum: ['json', 'rag'],
    default: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
