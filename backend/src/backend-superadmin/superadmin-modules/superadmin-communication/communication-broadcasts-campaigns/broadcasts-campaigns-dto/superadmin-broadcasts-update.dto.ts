// RESPONSIBILITY: Validates partial update payload for PATCH /superadmin/broadcasts/:id (Rules 10, 46, 103).
// FLOW: HTTP Body -> GlobalValidationPipe -> CommandController -> OrchestratorService -> WriteRepository.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  BROADCAST_AUDIENCE_VALUES,
  BROADCAST_CHANNEL_VALUES,
  BROADCAST_WIRE_STATUSES,
  SUPERADMIN_BROADCASTS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import { normalizeOptionalIsoInput } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';

import type {
  BroadcastAudience,
  BroadcastChannel,
  BroadcastWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

/** Partial DTO for editing a platform broadcast campaign or transitioning status. */
export class SuperadminBroadcastUpdateDto {
  @ApiPropertyOptional({ minLength: 3, maxLength: 160 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({ minLength: 5, maxLength: 5000 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(5)
  @MaxLength(5000)
  content?: string;

  @ApiPropertyOptional({ type: [String], maxItems: SUPERADMIN_BROADCASTS_LIMITS.MAX_TARGET_GYMS })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(SUPERADMIN_BROADCASTS_LIMITS.MAX_TARGET_GYMS)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  targetGymIds?: string[];

  @ApiPropertyOptional({ enum: BROADCAST_WIRE_STATUSES })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(BROADCAST_WIRE_STATUSES)
  status?: BroadcastWireStatus;

  @ApiPropertyOptional({ nullable: true, format: 'date-time' })
  @IsOptional()
  @Transform(({ value }) => normalizeOptionalIsoInput(value))
  @IsISO8601()
  scheduledDate?: string | null;

  @ApiPropertyOptional({ enum: BROADCAST_CHANNEL_VALUES })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(BROADCAST_CHANNEL_VALUES)
  channel?: BroadcastChannel;

  @ApiPropertyOptional({ enum: BROADCAST_AUDIENCE_VALUES })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(BROADCAST_AUDIENCE_VALUES)
  audience?: BroadcastAudience;
}
