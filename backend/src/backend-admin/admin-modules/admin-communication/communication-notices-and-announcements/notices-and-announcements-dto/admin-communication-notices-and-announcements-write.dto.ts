// RESPONSIBILITY: Validated write body DTO for POST/PATCH /api/v1/admin/announcements (Rules 12, 46, 95).
// FLOW: HTTP Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { ANNOUNCEMENTS_LIMITS } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';
import {
  AnnouncementPriority,
  AnnouncementStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function upperStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

function upperArr({ value }: { value: unknown }): unknown {
  return Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? v.trim().toUpperCase() : v)) : value;
}

/** Body DTO shared by create and update announcement mutations. */
export class UpsertAnnouncementDto {
  @ApiProperty({ maxLength: ANNOUNCEMENTS_LIMITS.MAX_TITLE_LENGTH })
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(ANNOUNCEMENTS_LIMITS.MAX_TITLE_LENGTH)
  title!: string;

  @ApiProperty({ maxLength: ANNOUNCEMENTS_LIMITS.MAX_BODY_LENGTH })
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(ANNOUNCEMENTS_LIMITS.MAX_BODY_LENGTH)
  body!: string;

  @ApiProperty({ enum: AnnouncementPriority })
  @Transform(upperStr) @IsEnum(AnnouncementPriority)
  priority!: AnnouncementPriority;

  @ApiProperty({ type: [String], example: ['ALL'] })
  @Transform(upperArr) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(4) @IsString({ each: true })
  audience!: string[];

  @ApiProperty({ type: [String], description: 'Target branch UUIDs belonging to caller gym.' })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(ANNOUNCEMENTS_LIMITS.MAX_TARGET_BRANCHES) @IsString({ each: true })
  gymIds!: string[];

  @ApiProperty({ example: '2026-12-25T09:00:00.000Z' })
  @Transform(trimStr) @IsISO8601()
  publishedAt!: string;

  @ApiProperty({ example: '2027-01-01T23:59:00.000Z' })
  @Transform(trimStr) @IsISO8601()
  expiresAt!: string;

  @ApiProperty({ default: false })
  @IsBoolean()
  isPinned!: boolean;

  @ApiPropertyOptional({ enum: AnnouncementStatus, description: 'Optional DRAFT save flag.' })
  @IsOptional() @Transform(upperStr) @IsEnum(AnnouncementStatus)
  status?: AnnouncementStatus;
}
