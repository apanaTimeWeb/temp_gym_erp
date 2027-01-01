// RESPONSIBILITY: Validates query params for GET /superadmin/messaging/notifications extending PaginationQueryDto (Rules 10, 46, 94, 117).
// FLOW: HTTP Query -> GlobalValidationPipe -> QueryController -> QueryService -> buildPaginationMeta().

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  NOTIFICATION_TYPE_VALUES,
  SUPERADMIN_NOTIFICATIONS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-constants/superadmin-notifications.constants';

import type { NotificationType } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';

function parseOptionalBoolean(value: unknown): unknown {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = sanitizePlainText(value).toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return value;
}

/** Query DTO for paginated and optionally filtered per-user notifications inbox. */
export class SuperadminNotificationsListQueryDto extends PaginationQueryDto {
  /** Default page size accommodating inbox lists while enforcing Rule 94 max 100 ceiling. */
  limit: number = SUPERADMIN_NOTIFICATIONS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: NOTIFICATION_TYPE_VALUES, description: 'Filter by severity type' })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const cleaned = sanitizePlainText(value);
    return cleaned.length > 0 ? cleaned.toUpperCase() : undefined;
  })
  @IsIn(NOTIFICATION_TYPE_VALUES)
  type?: NotificationType;

  @ApiPropertyOptional({ type: Boolean, description: 'Return only unread notifications when true' })
  @IsOptional()
  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsBoolean()
  unreadOnly?: boolean;
}
