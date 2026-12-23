// RESPONSIBILITY: Validates query params for GET /superadmin/broadcasts extending canonical PaginationQueryDto (Rules 10, 46, 94, 117).
// FLOW: HTTP Query -> GlobalValidationPipe -> QueryController -> QueryService -> buildPaginationMeta().

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  BROADCAST_STATUS_FILTERS,
  SUPERADMIN_BROADCASTS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';

import type { BroadcastStatusFilter } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

function cleanQuery(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Query DTO for paginated and filterable platform broadcasts listing. */
export class SuperadminBroadcastsListQueryDto extends PaginationQueryDto {
  /** Default page size aligned with FE broadcasts table (10 rows per page). */
  limit: number = SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: 200, description: 'Search title or announcement body' })
  @IsOptional()
  @Transform(({ value }) => cleanQuery(value))
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({
    enum: BROADCAST_STATUS_FILTERS,
    default: 'ALL',
    description: 'Campaign lifecycle or FAILED delivery filter',
  })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanQuery(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsIn(BROADCAST_STATUS_FILTERS)
  status?: BroadcastStatusFilter;
}
