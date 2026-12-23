// RESPONSIBILITY: Validates query params for GET /superadmin/broadcasts (Rules 10, 46, 94, 117).
// FLOW: HTTP Query -> GlobalValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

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
export class SuperadminBroadcastsListQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: SUPERADMIN_BROADCASTS_LIMITS.MAX_LIMIT,
    default: SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_BROADCASTS_LIMITS.MAX_LIMIT)
  limit: number = SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @Transform(({ value }) => cleanQuery(value))
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ enum: BROADCAST_STATUS_FILTERS, default: 'ALL' })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanQuery(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsIn(BROADCAST_STATUS_FILTERS)
  status?: BroadcastStatusFilter;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanQuery(value);
    return typeof cleaned === 'string' ? cleaned.toLowerCase() : cleaned;
  })
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
