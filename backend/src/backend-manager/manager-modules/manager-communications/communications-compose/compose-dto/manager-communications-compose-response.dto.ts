// RESPONSIBILITY: Swagger/OpenAPI response schemas for communications-compose endpoints (Rule 116).
// FLOW: Controllers @ApiResponse -> OpenAPI documentation matching frontend Zod contracts 1:1.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  COMPOSE_CHANNEL_WIRE_VALUES,
  COMPOSE_SEGMENT_WIRE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';

import type {
  ComposeChannelWire,
  ComposeSegmentWire,
  ComposeStatusWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';

/** OpenAPI schema for a single segment recipient row. */
export class CommRecipientResponseDto {
  @ApiProperty({ format: 'uuid' })
  memberId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  phone!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty({ example: '2026-12-31' })
  expiryDate!: string;

  @ApiProperty({ minimum: 0, description: 'Pending balance in integer minor units (Rule 109).' })
  pendingAmount!: number;

  @ApiProperty({ minimum: 0, description: 'Explicit minor-unit alias matching Rule 109.' })
  pendingAmountMinor!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;
}

/** OpenAPI schema for a queued campaign result. */
export class CommCampaignResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: COMPOSE_CHANNEL_WIRE_VALUES })
  channel!: ComposeChannelWire;

  @ApiProperty({ enum: COMPOSE_SEGMENT_WIRE_VALUES })
  segment!: ComposeSegmentWire;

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

  @ApiProperty({ example: 'scheduled' })
  status!: ComposeStatusWire;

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
