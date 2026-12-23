// RESPONSIBILITY: Validates POST /api/v1/superadmin/release-notes payload (Rules 15, 116).
// FLOW: HTTP body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> Orchestrator.createNote.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { RELEASE_NOTES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-constants/superadmin-release-notes.constants';

/** Creation DTO matching FE createReleaseNote payload 1:1. */
export class SuperadminReleaseNoteCreateDto {
  @ApiProperty({ minLength: 1, maxLength: RELEASE_NOTES_LIMITS.MAX_VERSION_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(RELEASE_NOTES_LIMITS.MAX_VERSION_LENGTH)
  version!: string;

  @ApiProperty({ minLength: 1, maxLength: RELEASE_NOTES_LIMITS.MAX_TITLE_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(RELEASE_NOTES_LIMITS.MAX_TITLE_LENGTH)
  title!: string;

  @ApiProperty({ minLength: 1, maxLength: RELEASE_NOTES_LIMITS.MAX_CONTENT_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(RELEASE_NOTES_LIMITS.MAX_CONTENT_LENGTH)
  content!: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
