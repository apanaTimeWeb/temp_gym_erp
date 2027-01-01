// RESPONSIBILITY: Validates POST /api/v1/manager/communications/campaigns payload mirroring frontend Zod schema 1:1 (Rules 37, 46, 95).
// FLOW: POST /api/v1/manager/communications/campaigns -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  COMPOSE_CHANNEL_WIRE_VALUES,
  COMPOSE_LIMITS,
  COMPOSE_SEGMENT_WIRE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';

import type {
  ComposeChannelWire,
  ComposeSegmentWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';

const cleanText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Request payload matching frontend sendCampaignRequestSchema 1:1. */
export class SendCampaignDto {
  @ApiProperty({ minLength: COMPOSE_LIMITS.MIN_TITLE_LENGTH, maxLength: COMPOSE_LIMITS.MAX_TITLE_LENGTH })
  @Transform(cleanText)
  @IsString()
  @MinLength(COMPOSE_LIMITS.MIN_TITLE_LENGTH)
  @MaxLength(COMPOSE_LIMITS.MAX_TITLE_LENGTH)
  title!: string;

  @ApiProperty({ enum: COMPOSE_CHANNEL_WIRE_VALUES, example: 'whatsapp' })
  @IsIn(COMPOSE_CHANNEL_WIRE_VALUES)
  channel!: ComposeChannelWire;

  @ApiProperty({ enum: COMPOSE_SEGMENT_WIRE_VALUES, example: 'expiring_7_days' })
  @IsIn(COMPOSE_SEGMENT_WIRE_VALUES)
  segment!: ComposeSegmentWire;

  @ApiProperty({ minLength: COMPOSE_LIMITS.MIN_MESSAGE_LENGTH, maxLength: COMPOSE_LIMITS.MAX_MESSAGE_LENGTH })
  @Transform(cleanText)
  @IsString()
  @MinLength(COMPOSE_LIMITS.MIN_MESSAGE_LENGTH)
  @MaxLength(COMPOSE_LIMITS.MAX_MESSAGE_LENGTH)
  message!: string;

  @ApiPropertyOptional({ maxLength: COMPOSE_LIMITS.MAX_SUBJECT_LENGTH, description: 'Required when channel is email.' })
  @Transform(cleanText)
  @IsOptional()
  @IsString()
  @MaxLength(COMPOSE_LIMITS.MAX_SUBJECT_LENGTH)
  subject?: string;

  @ApiProperty({ minimum: 0, maximum: COMPOSE_LIMITS.MAX_CUSTOM_RECIPIENT_COUNT, description: 'Recomputed authoritatively from DB for non-custom segments; bounded by branch member count for custom.' })
  @IsInt()
  @Min(0)
  @Max(COMPOSE_LIMITS.MAX_CUSTOM_RECIPIENT_COUNT)
  recipientCount!: number;

  @ApiProperty({ minLength: 1, maxLength: COMPOSE_LIMITS.MAX_SEGMENT_LABEL_LENGTH })
  @Transform(cleanText)
  @IsString()
  @MinLength(1)
  @MaxLength(COMPOSE_LIMITS.MAX_SEGMENT_LABEL_LENGTH)
  segmentLabel!: string;
}
