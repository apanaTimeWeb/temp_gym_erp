// RESPONSIBILITY: Validates create and update DTO payloads for communication automations with HTML sanitization (Rules 37, 46, 95).
// FLOW: POST/PATCH /api/v1/manager/communications/automations* -> Global ValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  AUTOMATION_LIMITS,
  AUTOMATION_PATTERNS,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';
import {
  CommAutomationChannel,
  CommAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Request payload for POST /api/v1/manager/communications/automations. */
export class CreateCommAutomationDto {
  @ApiProperty({ enum: CommAutomationType, example: CommAutomationType.BIRTHDAY })
  @IsEnum(CommAutomationType)
  type!: CommAutomationType;

  @ApiProperty({ example: 'Birthday Wishes', maxLength: AUTOMATION_LIMITS.MAX_TITLE_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(AUTOMATION_LIMITS.MIN_TITLE_LENGTH)
  @MaxLength(AUTOMATION_LIMITS.MAX_TITLE_LENGTH)
  title!: string;

  @ApiProperty({ example: 'Automatically send a WhatsApp wish on member birthdays.', maxLength: AUTOMATION_LIMITS.MAX_DESCRIPTION_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(AUTOMATION_LIMITS.MAX_DESCRIPTION_LENGTH)
  description!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  enabled!: boolean;

  @ApiProperty({ enum: CommAutomationChannel, example: CommAutomationChannel.WHATSAPP })
  @IsEnum(CommAutomationChannel)
  channel!: CommAutomationChannel;

  @ApiProperty({ example: 'Hi {name}, wishing you a very Happy Birthday!', maxLength: AUTOMATION_LIMITS.MAX_TEMPLATE_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(AUTOMATION_LIMITS.MIN_TEMPLATE_LENGTH)
  @MaxLength(AUTOMATION_LIMITS.MAX_TEMPLATE_LENGTH)
  messageTemplate!: string;

  @ApiProperty({ example: '09:00', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' })
  @Transform(sanitizeText)
  @IsString()
  @Matches(AUTOMATION_PATTERNS.SEND_TIME_HHMM)
  sendTime!: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Optional same-DB campaign_templates UUID.' })
  @IsOptional()
  @IsUUID()
  templateId?: string;
}

/** Request payload for PATCH /api/v1/manager/communications/automations/:id. */
export class UpdateCommAutomationDto {
  @ApiPropertyOptional({ enum: CommAutomationType })
  @IsOptional()
  @IsEnum(CommAutomationType)
  type?: CommAutomationType;

  @ApiPropertyOptional({ maxLength: AUTOMATION_LIMITS.MAX_TITLE_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(AUTOMATION_LIMITS.MIN_TITLE_LENGTH)
  @MaxLength(AUTOMATION_LIMITS.MAX_TITLE_LENGTH)
  title?: string;

  @ApiPropertyOptional({ maxLength: AUTOMATION_LIMITS.MAX_DESCRIPTION_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MaxLength(AUTOMATION_LIMITS.MAX_DESCRIPTION_LENGTH)
  description?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ enum: CommAutomationChannel })
  @IsOptional()
  @IsEnum(CommAutomationChannel)
  channel?: CommAutomationChannel;

  @ApiPropertyOptional({ maxLength: AUTOMATION_LIMITS.MAX_TEMPLATE_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(AUTOMATION_LIMITS.MIN_TEMPLATE_LENGTH)
  @MaxLength(AUTOMATION_LIMITS.MAX_TEMPLATE_LENGTH)
  messageTemplate?: string;

  @ApiPropertyOptional({ example: '09:00' })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @Matches(AUTOMATION_PATTERNS.SEND_TIME_HHMM)
  sendTime?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  templateId?: string;
}
