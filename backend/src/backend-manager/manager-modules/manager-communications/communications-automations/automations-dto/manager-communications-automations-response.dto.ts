// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for communications-automations endpoints (Rules 12, 116).
// FLOW: Controllers @ApiResponse({ type: ... }) -> Swagger schema generation.

import { ApiProperty } from '@nestjs/swagger';

import {
  CommAutomationChannel,
  CommAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';

/** Swagger schema representing a CommAutomation response record. */
export class CommAutomationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: CommAutomationType, example: CommAutomationType.BIRTHDAY })
  type!: CommAutomationType;

  @ApiProperty({ example: 'Birthday Wishes' })
  title!: string;

  @ApiProperty({ example: 'Automatically send a WhatsApp wish on member birthdays.' })
  description!: string;

  @ApiProperty({ example: true })
  enabled!: boolean;

  @ApiProperty({ enum: CommAutomationChannel, example: CommAutomationChannel.WHATSAPP })
  channel!: CommAutomationChannel;

  @ApiProperty({ example: 'Hi {name}, wishing you a very Happy Birthday!' })
  messageTemplate!: string;

  @ApiProperty({ example: '09:00' })
  sendTime!: string;
}

/** Swagger schema representing delete confirmation payload. */
export class CommAutomationDeleteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
