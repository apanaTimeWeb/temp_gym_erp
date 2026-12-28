// RESPONSIBILITY: Validates query parameters for GET /api/v1/trainer/notifications incl. pagination, filters, search, and ?format=rag (Rules 3, 17, 94, 117).
// FLOW: QueryController -> ValidationPipe(transform, whitelist, forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  TRAINER_NOTIFICATION_READ_FILTERS,
  TRAINER_NOTIFICATION_TYPE_FILTERS,
  TRAINER_NOTIFICATIONS_BOUNDS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';

import type {
  TrainerNotificationReadFilter,
  TrainerNotificationTypeFilter,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Query DTO matching FE pagination, filter, type, search, and RAG parameters 1:1. */
export class TrainerAccountNotificationsQueryDto {
  @ApiPropertyOptional({ default: TRAINER_NOTIFICATIONS_BOUNDS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = TRAINER_NOTIFICATIONS_BOUNDS.DEFAULT_PAGE;

  @ApiPropertyOptional({
    default: TRAINER_NOTIFICATIONS_BOUNDS.DEFAULT_LIMIT,
    minimum: TRAINER_NOTIFICATIONS_BOUNDS.MIN_LIMIT,
    maximum: TRAINER_NOTIFICATIONS_BOUNDS.MAX_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(TRAINER_NOTIFICATIONS_BOUNDS.MIN_LIMIT)
  @Max(TRAINER_NOTIFICATIONS_BOUNDS.MAX_LIMIT)
  limit: number = TRAINER_NOTIFICATIONS_BOUNDS.DEFAULT_LIMIT;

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

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
