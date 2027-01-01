// RESPONSIBILITY: Swagger/OpenAPI response schemas for churn-recovery endpoints (Rule 116).
// FLOW: Controllers @ApiResponse -> OpenAPI schema documentation matching frontend Zod contracts 1:1.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  CHURN_REASON_WIRE_VALUES,
  WIN_BACK_CHANNEL_WIRE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';

import type {
  ChurnReasonWire,
  WinBackChannelWire,
  WinBackStatusWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

/** OpenAPI schema for a single churned member item. */
export class ChurnedMemberResponseDto {
  @ApiProperty({ format: 'uuid' })
  memberId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  phone!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  plan!: string;

  @ApiProperty({ example: '2025-09-02' })
  exitDate!: string;

  @ApiProperty({ minimum: 0 })
  daysSinceExit!: number;

  @ApiProperty({ enum: CHURN_REASON_WIRE_VALUES })
  reason!: ChurnReasonWire;

  @ApiProperty({ nullable: true })
  lastContactedAt!: string | null;

  @ApiProperty()
  recovered!: boolean;

  @ApiProperty({ minimum: 0, description: 'Authoritative lifetime paid amount in integer minor units (Rule 109).' })
  lifetimeValue!: number;

  @ApiProperty({ minimum: 0, description: 'Explicit minor-unit alias matching Rule 109.' })
  lifetimeValueMinor!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;
}

/** OpenAPI schema for churn-recovery KPI summary. */
export class ChurnKpiResponseDto {
  @ApiProperty({ minimum: 0 })
  totalChurned!: number;

  @ApiProperty({ minimum: 0 })
  churnedThisMonth!: number;

  @ApiProperty({ minimum: 0, maximum: 100 })
  recoveryRate!: number;

  @ApiProperty({ minimum: 0 })
  avgDaysSinceExit!: number;
}

/** OpenAPI schema for queued win-back campaign result. */
export class WinBackCampaignResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: WIN_BACK_CHANNEL_WIRE_VALUES })
  channel!: WinBackChannelWire;

  @ApiProperty({ example: 'expired' })
  segment!: 'expired';

  @ApiProperty({ example: 'Win-Back (Lost)' })
  segmentLabel!: string;

  @ApiProperty()
  message!: string;

  @ApiPropertyOptional()
  subject?: string;

  @ApiProperty({ example: 1 })
  recipientCount!: number;

  @ApiProperty({ example: 0 })
  sentCount!: number;

  @ApiProperty({ example: 'scheduled' })
  status!: WinBackStatusWire;

  @ApiProperty()
  sentAt!: string;

  @ApiProperty()
  sentBy!: string;

  @ApiProperty({ example: 0 })
  failedCount!: number;

  @ApiProperty({ example: 0 })
  deliveredCount!: number;

  @ApiPropertyOptional()
  scheduledAt?: string;
}
