// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/team/alerts request body (Rules 15, 116).
// FLOW: HTTP body -> GlobalValidationPipe -> SuperadminTeamAlertPreferencesUpdateDto.

import { ApiProperty } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** Single alert preference toggle item matching SuperadminTeamAlertPreferencesUpdateRequestSchema. */
export class TeamAlertPreferenceItemDto {
  @ApiProperty({ example: 'High API Error Rate' })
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
  @ValidateNested({ each: true })
  @Type(() => TeamAlertPreferenceItemDto)
  preferences!: TeamAlertPreferenceItemDto[];
}
