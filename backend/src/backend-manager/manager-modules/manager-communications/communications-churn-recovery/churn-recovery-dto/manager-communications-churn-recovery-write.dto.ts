// RESPONSIBILITY: Validates POST /api/v1/manager/communications/win-back payload mirroring frontend Zod schema 1:1 (Rules 37, 46, 95).
// FLOW: POST /api/v1/manager/communications/win-back -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  CHURN_RECOVERY_LIMITS,
  WIN_BACK_CHANNEL_WIRE_VALUES,
  WIN_BACK_TIER_WIRE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';

import type {
  WinBackChannelWire,
  WinBackTierWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

const cleanText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Request payload matching frontend winBackMessageRequestSchema 1:1 (client contact fields are NOT trusted as DB authority). */
export class SendWinBackMessageDto {
  @ApiProperty({ format: 'uuid', description: 'Target churned member UUID inside caller gym/branch.' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  memberId!: string;

  @ApiProperty({ maxLength: CHURN_RECOVERY_LIMITS.MAX_MEMBER_NAME_LENGTH, description: 'Accepted for FE parity; DB name is stored authoritatively.' })
  @Transform(cleanText)
  @IsString()
  @MinLength(1)
  @MaxLength(CHURN_RECOVERY_LIMITS.MAX_MEMBER_NAME_LENGTH)
  memberName!: string;

  @ApiProperty({ maxLength: CHURN_RECOVERY_LIMITS.MAX_PHONE_LENGTH, description: 'Accepted for FE parity; DB phone is used authoritatively.' })
  @Transform(cleanText)
  @IsString()
  @MinLength(1)
  @MaxLength(CHURN_RECOVERY_LIMITS.MAX_PHONE_LENGTH)
  phone!: string;

  @ApiProperty({ maxLength: CHURN_RECOVERY_LIMITS.MAX_EMAIL_LENGTH, description: 'Accepted for FE parity (may be empty for WhatsApp).' })
  @Transform(cleanText)
  @IsString()
  @MaxLength(CHURN_RECOVERY_LIMITS.MAX_EMAIL_LENGTH)
  email!: string;

  @ApiProperty({ enum: WIN_BACK_CHANNEL_WIRE_VALUES, example: 'whatsapp' })
  @IsIn(WIN_BACK_CHANNEL_WIRE_VALUES)
  channel!: WinBackChannelWire;

  @ApiProperty({ enum: WIN_BACK_TIER_WIRE_VALUES, example: '7_days' })
  @IsIn(WIN_BACK_TIER_WIRE_VALUES)
  templateTier!: WinBackTierWire;

  @ApiProperty({ minLength: CHURN_RECOVERY_LIMITS.MIN_MESSAGE_LENGTH, maxLength: CHURN_RECOVERY_LIMITS.MAX_MESSAGE_LENGTH })
  @Transform(cleanText)
  @IsString()
  @MinLength(CHURN_RECOVERY_LIMITS.MIN_MESSAGE_LENGTH)
  @MaxLength(CHURN_RECOVERY_LIMITS.MAX_MESSAGE_LENGTH)
  message!: string;

  @ApiProperty({ maxLength: CHURN_RECOVERY_LIMITS.MAX_SUBJECT_LENGTH, description: 'Required (>= 3 chars) when channel is email.' })
  @Transform(cleanText)
  @IsString()
  @MaxLength(CHURN_RECOVERY_LIMITS.MAX_SUBJECT_LENGTH)
  subject!: string;
}
