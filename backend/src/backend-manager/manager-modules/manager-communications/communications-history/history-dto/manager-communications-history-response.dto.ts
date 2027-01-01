// RESPONSIBILITY: Swagger/OpenAPI response schemas for read-only communications-history endpoints (Rule 116).
// FLOW: QueryController @ApiResponse -> OpenAPI documentation matching frontend Zod contracts 1:1.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { HISTORY_WIRE_CHANNEL_VALUES } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';

import type {
  HistoryWireChannel,
  HistoryWireSegment,
  HistoryWireStatus,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

/** OpenAPI schema for a single campaign history row. */
export class HistoryCampaignResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: HISTORY_WIRE_CHANNEL_VALUES })
  channel!: HistoryWireChannel;

  @ApiProperty()
  segment!: HistoryWireSegment;

  @ApiProperty()
  segmentLabel!: string;

  @ApiProperty()
  message!: string;

  @ApiPropertyOptional()
  subject?: string;

  @ApiProperty({ minimum: 0 })
  recipientCount!: number;

  @ApiProperty({ minimum: 0 })
  sentCount!: number;

  @ApiProperty()
  status!: HistoryWireStatus;

  @ApiProperty()
  sentAt!: string;

  @ApiProperty()
  sentBy!: string;

  @ApiProperty({ minimum: 0 })
  failedCount!: number;

  @ApiProperty({ minimum: 0 })
  deliveredCount!: number;

  @ApiPropertyOptional()
  scheduledAt?: string;
}

/** OpenAPI schema for paginated history list payload. */
export class HistoryCampaignsListResponseDto {
  @ApiProperty({ type: [HistoryCampaignResponseDto] })
  campaigns!: HistoryCampaignResponseDto[];

  @ApiProperty({ minimum: 0 })
  total!: number;
}

/** OpenAPI schema for communication KPI summary. */
export class HistoryKpiResponseDto {
  @ApiProperty({ minimum: 0 })
  totalSent!: number;

  @ApiProperty({ minimum: 0 })
  whatsappSent!: number;

  @ApiProperty({ minimum: 0 })
  emailSent!: number;

  @ApiProperty({ minimum: 0 })
  campaignsThisMonth!: number;
}
