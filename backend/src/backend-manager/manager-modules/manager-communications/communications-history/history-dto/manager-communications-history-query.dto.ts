// RESPONSIBILITY: Validates query parameters for campaign history listing and KPI endpoints (Rules 12, 37, 94, 117).
// FLOW: GET /api/v1/manager/communications/{campaigns,kpis} -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Max, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  HISTORY_CHANNEL_FILTER_VALUES,
  HISTORY_LIMITS,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';
import {
  normalizeHistoryChannel,
  normalizeHistorySearch,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-domain/manager-communications-history.domain';

import type { HistoryChannelFilter } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

/** Format-only query DTO supporting ?format=json|rag on KPI endpoint. */
export class HistoryFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for GET /api/v1/manager/communications/campaigns (defaults to limit=10 matching FE COMM_ITEMS_PER_PAGE). */
export class HistoryCampaignsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: HISTORY_LIMITS.DEFAULT_LIMIT, maximum: HISTORY_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Max(HISTORY_LIMITS.MAX_LIMIT)
  override limit = HISTORY_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: HISTORY_LIMITS.MAX_SEARCH_LENGTH, description: 'Case-insensitive campaign title search.' })
  @Transform(({ value }: { value: unknown }) => normalizeHistorySearch(value))
  @IsOptional()
  @IsString()
  @MaxLength(HISTORY_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: HISTORY_CHANNEL_FILTER_VALUES, description: 'Channel filter (blank or "all" ignored).' })
  @Transform(({ value }: { value: unknown }) => normalizeHistoryChannel(value))
  @IsOptional()
  @IsIn(HISTORY_CHANNEL_FILTER_VALUES)
  channel?: HistoryChannelFilter;
}
