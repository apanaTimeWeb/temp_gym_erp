// RESPONSIBILITY: Validates create payload for POST /superadmin/messaging/messages matching FE TenantMessageCreatePayloadSchema (Rules 10, 46, 103).
// FLOW: HTTP Body -> GlobalValidationPipe -> CommandController -> OrchestratorService -> WriteRepository.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  MESSAGE_CHANNEL_VALUES,
  SUPERADMIN_MESSAGES_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';

import type { MessageChannel } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';

/** DTO for queueing a direct platform-to-tenant message. */
export class SuperadminMessageCreateDto {
  @ApiProperty({ format: 'uuid', description: 'Target active platform_gyms UUID' })
  @IsUUID('all')
  tenantId!: string;

  @ApiProperty({ minLength: 1, maxLength: 120, description: 'Expected tenant gym display name' })
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  tenantName!: string;

  @ApiProperty({ enum: MESSAGE_CHANNEL_VALUES })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(MESSAGE_CHANNEL_VALUES)
  channel!: MessageChannel;

  @ApiProperty({ minLength: 1, maxLength: SUPERADMIN_MESSAGES_LIMITS.MAX_SUBJECT_LEN })
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_MESSAGES_LIMITS.MAX_SUBJECT_LEN)
  subject!: string;

  @ApiProperty({ minLength: 1, maxLength: SUPERADMIN_MESSAGES_LIMITS.MAX_BODY_LEN })
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_MESSAGES_LIMITS.MAX_BODY_LEN)
  body!: string;
}
