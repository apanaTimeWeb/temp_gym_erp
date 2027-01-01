// RESPONSIBILITY: Strict query & command DTOs for /api/v1/superadmin/tickets (Rules 12, 75, 83, 94).
// FLOW: HTTP query/body -> ValidationPipe (whitelist + forbidNonWhitelisted) -> Controllers.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { SUPPORT_TICKET_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.constants';
import {
  PlatformSupportPriority,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';

const trimSanitized = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Paginated list filter DTO for GET /api/v1/superadmin/tickets. */
export class SuperadminTicketsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ maxLength: SUPPORT_TICKET_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPPORT_TICKET_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: PlatformSupportStatus })
  @IsOptional()
  @IsEnum(PlatformSupportStatus)
  status?: PlatformSupportStatus;

  @ApiPropertyOptional({ enum: PlatformSupportPriority })
  @IsOptional()
  @IsEnum(PlatformSupportPriority)
  priority?: PlatformSupportPriority;
}

/** Update DTO for PATCH /api/v1/superadmin/tickets/:id. */
export class SuperadminTicketUpdateDto {
  @ApiPropertyOptional({ maxLength: SUPPORT_TICKET_LIMITS.MAX_SUBJECT_LENGTH })
  @Transform(trimSanitized)
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(SUPPORT_TICKET_LIMITS.MAX_SUBJECT_LENGTH)
  subject?: string;

  @ApiPropertyOptional({ maxLength: SUPPORT_TICKET_LIMITS.MAX_DESCRIPTION_LENGTH })
  @Transform(trimSanitized)
  @IsOptional()
  @IsString()
  @MaxLength(SUPPORT_TICKET_LIMITS.MAX_DESCRIPTION_LENGTH)
  description?: string;

  @ApiPropertyOptional({ enum: PlatformSupportStatus })
  @IsOptional()
  @IsEnum(PlatformSupportStatus)
  status?: PlatformSupportStatus;

  @ApiPropertyOptional({ enum: PlatformSupportPriority })
  @IsOptional()
  @IsEnum(PlatformSupportPriority)
  priority?: PlatformSupportPriority;
}

/** Reply DTO for POST /api/v1/superadmin/tickets/:id/reply. */
export class SuperadminTicketReplyDto {
  @ApiProperty({ maxLength: SUPPORT_TICKET_LIMITS.MAX_REPLY_LENGTH })
  @Transform(trimSanitized)
  @IsString()
  @MinLength(1)
  @MaxLength(SUPPORT_TICKET_LIMITS.MAX_REPLY_LENGTH)
  replyText!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isInternalNote?: boolean;

  @ApiPropertyOptional({ enum: PlatformSupportStatus })
  @IsOptional()
  @IsEnum(PlatformSupportStatus)
  statusOnReply?: PlatformSupportStatus;
}

/** Assign DTO for POST /api/v1/superadmin/tickets/:id/assign (UUID or email). */
export class SuperadminTicketAssignDto {
  @ApiProperty({ maxLength: SUPPORT_TICKET_LIMITS.MAX_ASSIGNEE_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPPORT_TICKET_LIMITS.MAX_ASSIGNEE_LENGTH)
  assignee!: string;
}
