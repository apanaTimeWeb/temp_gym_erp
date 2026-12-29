// RESPONSIBILITY: Validates query parameters for GET /api/v1/trainer/notifications incl. pagination, filters, search, and ?format=rag (Rules 3, 17, 94, 117).
// FLOW: QueryController -> ValidationPipe(transform, whitelist, forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  TRAINER_NOTIFICATION_READ_FILTERS,
  TRAINER_NOTIFICATION_TYPE_FILTERS,
  TRAINER_NOTIFICATIONS_BOUNDS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';

import type {
  TrainerNotificationReadFilter,
  TrainerNotificationTypeFilter,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Query DTO extending canonical PaginationQueryDto (Rule 94) with FE-aligned notification filters. */
export class TrainerAccountNotificationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TRAINER_NOTIFICATION_READ_FILTERS, default: 'all' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(TRAINER_NOTIFICATION_READ_FILTERS)
  filter: TrainerNotificationReadFilter = 'all';

  @ApiPropertyOptional({ enum: TRAINER_NOTIFICATION_TYPE_FILTERS, default: 'ALL' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(TRAINER_NOTIFICATION_TYPE_FILTERS)
  type: TrainerNotificationTypeFilter = 'ALL';

  @ApiPropertyOptional({ maxLength: TRAINER_NOTIFICATIONS_BOUNDS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(TRAINER_NOTIFICATIONS_BOUNDS.MAX_SEARCH_LENGTH)
  search?: string;
}
