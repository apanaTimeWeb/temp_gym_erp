// RESPONSIBILITY: Validates create, reply, and update DTO payloads for support tickets with HTML sanitization (Rules 37, 46, 95).
// FLOW: POST/PATCH /api/v1/manager/support-tickets* -> Global ValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_LIMITS,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';
import {
  BranchSupportPriority,
  BranchSupportStatus,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

/** Request payload for POST /api/v1/manager/support-tickets. */
export class CreateSupportTicketDto {
  @ApiProperty({ example: 'SMS Gateway Balance Running Low', minLength: 5, maxLength: 120 })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(SUPPORT_TICKET_LIMITS.SUBJECT_MIN_LENGTH)
  @MaxLength(SUPPORT_TICKET_LIMITS.SUBJECT_MAX_LENGTH)
  subject!: string;

  @ApiProperty({ enum: SUPPORT_TICKET_CATEGORIES, example: 'Technical Issue' })
  @IsIn(SUPPORT_TICKET_CATEGORIES)
  category!: string;

  @ApiProperty({ enum: BranchSupportPriority, example: BranchSupportPriority.URGENT })
  @IsEnum(BranchSupportPriority)
  priority!: BranchSupportPriority;

  @ApiProperty({ example: 'Promotional and OTP SMS quota is below 500 units.', minLength: 10, maxLength: 2000 })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(SUPPORT_TICKET_LIMITS.DESCRIPTION_MIN_LENGTH)
  @MaxLength(SUPPORT_TICKET_LIMITS.DESCRIPTION_MAX_LENGTH)
  description!: string;
}

/** Request payload for POST /api/v1/manager/support-tickets/:id/reply. */
export class ReplySupportTicketDto {
  @ApiProperty({ example: 'Thank you, please notify once topped up.', minLength: 2, maxLength: 1000 })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(SUPPORT_TICKET_LIMITS.REPLY_MIN_LENGTH)
  @MaxLength(SUPPORT_TICKET_LIMITS.REPLY_MAX_LENGTH)
  message!: string;
}

/** Request payload for PATCH /api/v1/manager/support-tickets/:id. */
export class UpdateSupportTicketDto {
  @ApiPropertyOptional({ minLength: 5, maxLength: 120 })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(SUPPORT_TICKET_LIMITS.SUBJECT_MIN_LENGTH)
  @MaxLength(SUPPORT_TICKET_LIMITS.SUBJECT_MAX_LENGTH)
  subject?: string;

  @ApiPropertyOptional({ enum: SUPPORT_TICKET_CATEGORIES })
  @IsOptional()
  @IsIn(SUPPORT_TICKET_CATEGORIES)
  category?: string;

  @ApiPropertyOptional({ enum: BranchSupportPriority })
  @IsOptional()
  @IsEnum(BranchSupportPriority)
  priority?: BranchSupportPriority;

  @ApiPropertyOptional({ enum: BranchSupportStatus })
  @IsOptional()
  @IsEnum(BranchSupportStatus)
  status?: BranchSupportStatus;
}
