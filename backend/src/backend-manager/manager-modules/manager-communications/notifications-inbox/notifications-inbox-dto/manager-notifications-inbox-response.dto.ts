// RESPONSIBILITY: Swagger/OpenAPI response schemas for notifications-inbox endpoints (Rule 116).
// FLOW: QueryController @ApiResponse -> OpenAPI documentation matching frontend Zod contracts 1:1.

import { ApiProperty } from '@nestjs/swagger';

import {
  NOTIFS_INBOX_PRIORITY_VALUES,
  NOTIFS_INBOX_STATUS_VALUES,
  NOTIFS_INBOX_TYPE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';

import type {
  NotifPriorityWire,
  NotifStatusWire,
  NotifTypeWire,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

/** OpenAPI schema for a single notification inbox item. */
export class NotifInboxItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: NOTIFS_INBOX_TYPE_VALUES })
  type!: NotifTypeWire;

  @ApiProperty({ enum: NOTIFS_INBOX_PRIORITY_VALUES })
  priority!: NotifPriorityWire;

  @ApiProperty({ enum: NOTIFS_INBOX_STATUS_VALUES })
  status!: NotifStatusWire;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  message!: string;

  @ApiProperty({ nullable: true })
  memberId!: string | null;

  @ApiProperty({ nullable: true })
  memberName!: string | null;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty({ nullable: true })
  readAt!: string | null;
}

/** OpenAPI schema for paginated notifications list payload. */
export class NotifInboxListResponseDto {
  @ApiProperty({ type: [NotifInboxItemResponseDto] })
  notifications!: NotifInboxItemResponseDto[];

  @ApiProperty({ minimum: 0 })
  total!: number;
}

/** OpenAPI schema for notification KPI summary. */
export class NotifInboxKpiResponseDto {
  @ApiProperty({ minimum: 0 })
  total!: number;

  @ApiProperty({ minimum: 0 })
  unread!: number;

  @ApiProperty({ minimum: 0 })
  highPriority!: number;

  @ApiProperty({ minimum: 0 })
  todayCount!: number;
}
