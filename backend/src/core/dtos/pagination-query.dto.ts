// RESPONSIBILITY: Defines the single base PaginationQueryDto inherited by all paginated query DTOs (Rule 94 & Rule 117).
// FLOW: HTTP query params -> GlobalValidationPipe -> PaginationQueryDto -> Service/Repository -> buildPaginationMeta().

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * Standard pagination and RAG projection query parameters.
 * AI Notes: Always extend this class for paginated GET endpoints — never redefine page/limit locally (Rule 94).
 * Note: For UI dropdown lookup endpoints needing higher ceilings, override limit carefully per Rule 3 parity.
 */
export class PaginationQueryDto {
  /** 1-indexed page number. Defaults to 1. */
  @ApiPropertyOptional({
    description: '1-indexed page number',
    minimum: 1,
    default: 1,
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  /** Number of items per page (ceiling 100 per Rule 94). Defaults to 20. */
  @ApiPropertyOptional({
    description: 'Maximum number of records per page',
    minimum: 1,
    maximum: 100,
    default: 20,
    example: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  /** Response projection format: standard JSON envelope or token-optimized RAG markdown (Rule 117). */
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
