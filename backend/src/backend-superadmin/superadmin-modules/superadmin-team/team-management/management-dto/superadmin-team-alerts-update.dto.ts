// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/team/alerts request body (Rules 15, 116).
// FLOW: HTTP body -> GlobalValidationPipe -> SuperadminTeamAlertPreferencesUpdateDto.

import { ApiProperty } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { SUPERADMIN_TEAM_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-constants/superadmin-team-management.constants';

/** Single alert preference toggle item matching SuperadminTeamAlertPreferencesUpdateRequestSchema. */
export class TeamAlertPreferenceItemDto {
  @ApiProperty({ example: 'High API Error Rate' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  enabled!: boolean;
}

/** Batch update DTO for platform team alert preferences. */
export class SuperadminTeamAlertPreferencesUpdateDto {
  @ApiProperty({ type: [TeamAlertPreferenceItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SUPERADMIN_TEAM_LIMITS.MAX_ALERT_PREFERENCES_BATCH)
  @ValidateNested({ each: true })
  @Type(() => TeamAlertPreferenceItemDto)
  preferences!: TeamAlertPreferenceItemDto[];
}
