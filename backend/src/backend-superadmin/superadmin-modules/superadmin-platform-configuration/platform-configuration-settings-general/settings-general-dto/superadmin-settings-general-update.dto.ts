// RESPONSIBILITY: Strict DTO for PATCH /api/v1/superadmin/settings/:id (Rules 12, 75, 83).
// FLOW: HTTP JSON body -> ValidationPipe (whitelist + forbidNonWhitelisted) -> OrchestratorService.

import { ApiProperty } from '@nestjs/swagger';

import { IsString, MaxLength } from 'class-validator';

import { SUPERADMIN_SETTINGS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-constants/superadmin-settings-general.constants';

/** Strict single-field payload matching FE SettingUpdateSchema = z.object({ value: z.string() }). */
export class SuperadminSettingUpdateDto {
  @ApiProperty({
    description: 'New setting value coerced against the target setting dataType.',
    maxLength: SUPERADMIN_SETTINGS_LIMITS.MAX_VALUE_LENGTH,
  })
  @IsString()
  @MaxLength(SUPERADMIN_SETTINGS_LIMITS.MAX_VALUE_LENGTH)
  value!: string;
}
