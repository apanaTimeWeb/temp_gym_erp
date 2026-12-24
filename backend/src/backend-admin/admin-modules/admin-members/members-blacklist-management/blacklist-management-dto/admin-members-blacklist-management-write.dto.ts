// RESPONSIBILITY: Validated write DTO for creating a blacklist entry (Rules 12, 46, 95).
// FLOW: POST /api/v1/admin/blacklist -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import { BLACKLIST_LIMITS } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import { BlacklistScope } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

function trimString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Payload for `POST /api/v1/admin/blacklist`. Member PII fields are ignored authoritatively (read from DB). */
export class CreateBlacklistEntryDto {
  @ApiProperty({ description: 'UUID of target member belonging to caller gym.' })
  @IsUUID()
  memberId!: string;

  @ApiPropertyOptional({ description: 'Ignored server-side; authoritative name read from TENANT_DB.members.' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  memberName?: string;

  @ApiPropertyOptional({ description: 'Ignored server-side; authoritative phone read from TENANT_DB.members.' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(20)
  memberPhone?: string;

  @ApiPropertyOptional({ description: 'Ignored server-side; authoritative email read from TENANT_DB.members.' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(254)
  memberEmail?: string;

  @ApiProperty({ minLength: BLACKLIST_LIMITS.MIN_REASON_LENGTH, maxLength: BLACKLIST_LIMITS.MAX_REASON_LENGTH })
  @Transform(trimString)
  @IsString()
  @MinLength(BLACKLIST_LIMITS.MIN_REASON_LENGTH)
  @MaxLength(BLACKLIST_LIMITS.MAX_REASON_LENGTH)
  reason!: string;

  @ApiProperty({ enum: BlacklistScope })
  @IsEnum(BlacklistScope)
  scope!: BlacklistScope;

  @ApiProperty({ type: [String], description: '["all"] for GLOBAL, or branch UUID array for SPECIFIC.' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(BLACKLIST_LIMITS.MAX_ASSIGNED_BRANCHES)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  assignedGyms!: string[];
}
