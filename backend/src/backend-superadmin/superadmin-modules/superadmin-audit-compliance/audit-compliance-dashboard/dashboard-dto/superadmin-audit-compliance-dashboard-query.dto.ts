// RESPONSIBILITY: Validates query contract on GET /api/v1/superadmin/compliance allowing ?format=rag and rejecting unknown params (Rules 3, 28, 37, 117).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Strict query DTO allowing universal ?format=json|rag while rejecting unexpected query parameters. */
export class SuperadminComplianceQueryDto {
  @ApiPropertyOptional({
    enum: ['json', 'rag'],
    default: 'json',
    description: 'Output projection format (json or rag markdown)',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
