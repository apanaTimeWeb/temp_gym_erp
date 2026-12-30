// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/notifications (Rules 12, 46, 94).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import { NOTIFICATIONS_LIMITS } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-constants/admin-communication-notifications-center.constants';

function toBoolOpt({ value }: { value: unknown }): unknown {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return value;
}

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Query DTO for recipient notification feed with optional read filter, branch UUID, and pagination. */
export class AdminNotificationsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by read status (false = unread only).' })
  @IsOptional() @Transform(toBoolOpt) @IsBoolean()
  read?: boolean;

  @ApiPropertyOptional({ description: 'Optional branch UUID filter.' })
  @IsOptional() @Transform(trimOpt) @IsString()
  branchId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: NOTIFICATIONS_LIMITS.MAX_PAGE })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(NOTIFICATIONS_LIMITS.MAX_PAGE)
  page: number = NOTIFICATIONS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: NOTIFICATIONS_LIMITS.MAX_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(NOTIFICATIONS_LIMITS.MAX_LIMIT)
  limit: number = NOTIFICATIONS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json', description: 'Optional response format projection.' })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value)) @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
