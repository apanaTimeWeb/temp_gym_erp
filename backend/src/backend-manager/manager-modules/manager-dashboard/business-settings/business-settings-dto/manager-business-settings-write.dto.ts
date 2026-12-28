// RESPONSIBILITY: Validates PATCH /api/v1/manager/settings root partial payload (Rules 37, 46, 95).
// FLOW: PATCH /api/v1/manager/settings -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, ValidateNested } from 'class-validator';

import { BUSINESS_SETTINGS_LIMITS } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';
import {
  GymProfileSectionDto,
  PreferencesSectionDto,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-profile.dto';
import {
  MembershipSettingsSectionDto,
  NotificationTemplateDto,
  OperatingHoursDayDto,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-rules.dto';

/** Partial update DTO matching frontend Partial<ManagerAllSettings> 1:1. */
export class UpdateBusinessSettingsDto {
  @ApiPropertyOptional({ type: PreferencesSectionDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PreferencesSectionDto)
  preferences?: PreferencesSectionDto;

  @ApiPropertyOptional({ type: GymProfileSectionDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => GymProfileSectionDto)
  gymProfile?: GymProfileSectionDto;

  @ApiPropertyOptional({ type: [OperatingHoursDayDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(BUSINESS_SETTINGS_LIMITS.MAX_OPERATING_DAYS)
  @ValidateNested({ each: true })
  @Type(() => OperatingHoursDayDto)
  operatingHours?: OperatingHoursDayDto[];

  @ApiPropertyOptional({ type: MembershipSettingsSectionDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => MembershipSettingsSectionDto)
  membershipSettings?: MembershipSettingsSectionDto;

  @ApiPropertyOptional({ type: [NotificationTemplateDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(BUSINESS_SETTINGS_LIMITS.MAX_TEMPLATES)
  @ValidateNested({ each: true })
  @Type(() => NotificationTemplateDto)
  notificationTemplates?: NotificationTemplateDto[];
}
