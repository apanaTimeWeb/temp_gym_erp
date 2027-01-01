// RESPONSIBILITY: Validates query parameters for segment recipient listing endpoint (Rules 12, 37, 94, 117).
// FLOW: GET /api/v1/manager/communications/segments/:segment -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, Max } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { COMPOSE_LIMITS } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';

/** Query DTO for GET /api/v1/manager/communications/segments/:segment (limit defaults to 100 for FE array schema). */
export class SegmentRecipientsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: COMPOSE_LIMITS.DEFAULT_LIMIT, maximum: COMPOSE_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Max(COMPOSE_LIMITS.MAX_LIMIT)
  override limit = COMPOSE_LIMITS.DEFAULT_LIMIT;
}
