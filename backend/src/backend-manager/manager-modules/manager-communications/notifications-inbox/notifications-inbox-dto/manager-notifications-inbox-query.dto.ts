// RESPONSIBILITY: Validates query parameters for notifications inbox list and KPI endpoints (Rules 12, 37, 94, 117).
// FLOW: GET /api/v1/manager/notifications* -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Max, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  NOTIFS_INBOX_LIMITS,
  NOTIFS_INBOX_PRIORITY_VALUES,
  NOTIFS_INBOX_STATUS_VALUES,
  NOTIFS_INBOX_TYPE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';
import {
  normalizeNotifPriorityFilter,
  normalizeNotifSearch,
  normalizeNotifStatusFilter,
  normalizeNotifTypeFilter,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-domain/manager-notifications-inbox.domain';

import type {
  NotifPriorityWire,
  NotifStatusWire,
  NotifTypeWire,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

/** Format-only query DTO supporting ?format=json|rag on KPI endpoint. */
export class NotifsInboxFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for GET /api/v1/manager/notifications. */
export class NotifsInboxListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: NOTIFS_INBOX_LIMITS.DEFAULT_LIMIT, maximum: NOTIFS_INBOX_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Max(NOTIFS_INBOX_LIMITS.MAX_LIMIT)
  override limit = NOTIFS_INBOX_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: NOTIFS_INBOX_LIMITS.MAX_SEARCH_LENGTH })
  @Transform(({ value }: { value: unknown }) => normalizeNotifSearch(value))
  @IsOptional()
  @IsString()
  @MaxLength(NOTIFS_INBOX_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: NOTIFS_INBOX_TYPE_VALUES, description: 'Blank or ALL ignored.' })
  @Transform(({ value }: { value: unknown }) => normalizeNotifTypeFilter(value))
  @IsOptional()
  @IsIn(NOTIFS_INBOX_TYPE_VALUES)
  type?: NotifTypeWire;

  @ApiPropertyOptional({ enum: NOTIFS_INBOX_PRIORITY_VALUES, description: 'Blank or ALL ignored.' })
  @Transform(({ value }: { value: unknown }) => normalizeNotifPriorityFilter(value))
  @IsOptional()
  @IsIn(NOTIFS_INBOX_PRIORITY_VALUES)
  priority?: NotifPriorityWire;

  @ApiPropertyOptional({ enum: NOTIFS_INBOX_STATUS_VALUES, description: 'Blank or ALL ignored.' })
  @Transform(({ value }: { value: unknown }) => normalizeNotifStatusFilter(value))
  @IsOptional()
  @IsIn(NOTIFS_INBOX_STATUS_VALUES)
  status?: NotifStatusWire;
}
