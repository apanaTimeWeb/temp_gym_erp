// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/release-notes/:id payload (Rules 15, 116).
// FLOW: HTTP body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> Orchestrator.updateNote.

import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { RELEASE_NOTES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-constants/superadmin-release-notes.constants';

/** Partial update DTO matching FE updateReleaseNote payload 1:1. */
export class SuperadminReleaseNoteUpdateDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: RELEASE_NOTES_LIMITS.MAX_VERSION_LENGTH })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(RELEASE_NOTES_LIMITS.MAX_VERSION_LENGTH)
  version?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: RELEASE_NOTES_LIMITS.MAX_TITLE_LENGTH })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(RELEASE_NOTES_LIMITS.MAX_TITLE_LENGTH)
  title?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: RELEASE_NOTES_LIMITS.MAX_CONTENT_LENGTH })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(RELEASE_NOTES_LIMITS.MAX_CONTENT_LENGTH)
  content?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
