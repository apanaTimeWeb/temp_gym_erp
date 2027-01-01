// RESPONSIBILITY: Validates create, update, and resolve DTO payloads for grievances with HTML sanitization (Rules 37, 46, 95).
// FLOW: POST/PATCH /api/v1/manager/grievance* -> Global ValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { GRIEVANCE_LIMITS } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';
import {
  GrievanceCategory,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Request payload for POST /api/v1/manager/grievance. */
export class CreateGrievanceTicketDto {
  @ApiProperty({ example: 'Rahul Sharma', maxLength: GRIEVANCE_LIMITS.MAX_MEMBER_NAME_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(GRIEVANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(GRIEVANCE_LIMITS.MAX_MEMBER_NAME_LENGTH)
  memberName!: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Optional TENANT_DB.members UUID in caller branch.' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiProperty({ enum: GrievanceCategory, example: GrievanceCategory.HYGIENE })
  @IsEnum(GrievanceCategory)
  category!: GrievanceCategory;

  @ApiPropertyOptional({ example: 'Washroom hygiene concern', maxLength: GRIEVANCE_LIMITS.MAX_SUBJECT_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(GRIEVANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(GRIEVANCE_LIMITS.MAX_SUBJECT_LENGTH)
  subject?: string;

  @ApiProperty({ example: 'Washroom smells bad and handwash dispenser is empty.', maxLength: GRIEVANCE_LIMITS.MAX_ISSUE_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(GRIEVANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(GRIEVANCE_LIMITS.MAX_ISSUE_LENGTH)
  issue!: string;
}

/** Request payload for PATCH /api/v1/manager/grievance/:id. */
export class UpdateGrievanceTicketDto {
  @ApiPropertyOptional({ example: 'Rahul Sharma', maxLength: GRIEVANCE_LIMITS.MAX_MEMBER_NAME_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(GRIEVANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(GRIEVANCE_LIMITS.MAX_MEMBER_NAME_LENGTH)
  memberName?: string;

  @ApiPropertyOptional({ enum: GrievanceCategory })
  @IsOptional()
  @IsEnum(GrievanceCategory)
  category?: GrievanceCategory;

  @ApiPropertyOptional({ maxLength: GRIEVANCE_LIMITS.MAX_SUBJECT_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(GRIEVANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(GRIEVANCE_LIMITS.MAX_SUBJECT_LENGTH)
  subject?: string;

  @ApiPropertyOptional({ maxLength: GRIEVANCE_LIMITS.MAX_ISSUE_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(GRIEVANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(GRIEVANCE_LIMITS.MAX_ISSUE_LENGTH)
  issue?: string;

  @ApiPropertyOptional({ enum: [GrievanceStatus.OPEN, GrievanceStatus.RESOLVING, GrievanceStatus.INVESTIGATING] })
  @IsOptional()
  @IsEnum(GrievanceStatus)
  status?: GrievanceStatus;
}

/** Request payload for POST /api/v1/manager/grievance/:id/resolve. */
export class ResolveGrievanceTicketDto {
  @ApiProperty({ example: 'Housekeeping cleaned the washroom and refilled handwash.', maxLength: GRIEVANCE_LIMITS.MAX_RESOLUTION_NOTE_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(GRIEVANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(GRIEVANCE_LIMITS.MAX_RESOLUTION_NOTE_LENGTH)
  resolutionNote!: string;
}
