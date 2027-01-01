// RESPONSIBILITY: Validates query params for GET /superadmin/messaging/messages extending PaginationQueryDto (Rules 10, 46, 94, 117).
// FLOW: HTTP Query -> GlobalValidationPipe -> QueryController -> QueryService -> buildPaginationMeta().

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  MESSAGE_CHANNEL_VALUES,
  SUPERADMIN_MESSAGES_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';

import type { MessageChannel } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';

function cleanQuery(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Query DTO for paginated and filtered tenant messages listing. */
export class SuperadminMessagesListQueryDto extends PaginationQueryDto {
  /** Default page size aligned with FE ITEMS_PER_PAGE = 10. */
  limit: number = SUPERADMIN_MESSAGES_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: 200, description: 'Search tenant name, subject, or body' })
  @IsOptional()
  @Transform(({ value }) => cleanQuery(value))
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ enum: MESSAGE_CHANNEL_VALUES, description: 'Channel filter' })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanQuery(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsIn(MESSAGE_CHANNEL_VALUES)
  channel?: MessageChannel;

  @ApiPropertyOptional({ description: 'Inclusive start date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @Transform(({ value }) => cleanQuery(value))
  @IsString()
  @MaxLength(40)
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive end date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @Transform(({ value }) => cleanQuery(value))
  @IsString()
  @MaxLength(40)
  endDate?: string;
}
