// RESPONSIBILITY: Defines OpenAPI response DTOs matching FE Zod envelope schemas 1:1 (Rules 12, 28, 82, 94, 116).
// FLOW: Swagger/OpenAPI docs & controller response contracts -> ApiSuccess<List | Item | null>.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TRAINER_NOTIFICATION_TYPES } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';

import type { TrainerNotificationType } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Single trainer notification item matching FE TrainerNotificationsTrainerNotificationItemSchema. */
export class TrainerNotificationItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'PT Session Reminder — You have a PT session at 2:00 PM.' })
  text!: string;

  @ApiProperty({ example: '2026-12-28T10:00:00.000Z', description: 'UTC ISO-8601 timestamp (Rule 71).' })
  time!: string;

  @ApiProperty({ example: true })
  unread!: boolean;

  @ApiProperty({ enum: TRAINER_NOTIFICATION_TYPES, example: 'SYSTEM' })
  type!: TrainerNotificationType;

  @ApiPropertyOptional({ type: Object, example: { severity: 'INFO' } })
  metadata?: Record<string, unknown>;
}

/** Canonical PaginationMeta OpenAPI descriptor (Rule 94). */
export class TrainerNotificationsPaginationMetaDto {
  @ApiProperty({ example: 25 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 2 })
  totalPages!: number;

  @ApiProperty({ example: true })
  hasNextPage!: boolean;

  @ApiProperty({ example: false })
  hasPrevPage!: boolean;
}

/** Inner list data object matching FE TrainerNotificationsResponseSchema. */
export class TrainerNotificationsListDataDto {
  @ApiProperty({ type: [TrainerNotificationItemResponseDto] })
  notifications!: TrainerNotificationItemResponseDto[];

  @ApiProperty({ example: 25 })
  total!: number;
}

/** Paginated list envelope for GET /api/v1/trainer/notifications. */
export class TrainerNotificationsListEnvelopeDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'Notifications loaded.' })
  message!: string;

  @ApiProperty({ type: TrainerNotificationsListDataDto })
  data!: TrainerNotificationsListDataDto;

  @ApiProperty({ type: TrainerNotificationsPaginationMetaDto })
  meta!: TrainerNotificationsPaginationMetaDto;

  @ApiProperty({ format: 'uuid' })
  requestId!: string;
}

/** Envelope for PATCH /api/v1/trainer/trainer_notifications/:id/read. */
export class TrainerNotificationReadEnvelopeDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'Notification marked as read.' })
  message!: string;

  @ApiProperty({ type: TrainerNotificationItemResponseDto })
  data!: TrainerNotificationItemResponseDto;

  @ApiProperty({ format: 'uuid' })
  requestId!: string;
}

/** Envelope for PATCH /api/v1/trainer/trainer_notifications/read-all. */
export class TrainerNotificationsMarkAllReadEnvelopeDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'All notifications marked as read.' })
  message!: string;

  @ApiProperty({ nullable: true, example: null, type: Object })
  data!: null;

  @ApiProperty({ format: 'uuid' })
  requestId!: string;
}
