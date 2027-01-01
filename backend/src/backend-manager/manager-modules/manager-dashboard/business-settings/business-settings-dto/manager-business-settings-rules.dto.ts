// RESPONSIBILITY: Nested DTOs for operatingHours, membershipSettings, and notificationTemplates sections (Rules 37, 46, 75).
// FLOW: UpdateBusinessSettingsDto -> ValidationPipe -> Orchestrator.

import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  BUSINESS_SETTINGS_LIMITS,
  BUSINESS_SETTINGS_TEMPLATE_CHANNELS,
  BUSINESS_SETTINGS_TEMPLATE_TYPES,
  BUSINESS_SETTINGS_WEEKDAYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

import type {
  BusinessSettingsTemplateChannel,
  BusinessSettingsTemplateType,
  BusinessSettingsWeekday,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';

const clean = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

export class OperatingHoursDayDto {
  @IsIn(BUSINESS_SETTINGS_WEEKDAYS)
  day!: BusinessSettingsWeekday;

  @IsBoolean()
  isOpen!: boolean;

  @Transform(clean)
  @IsString()
  @MaxLength(8)
  openTime!: string;

  @Transform(clean)
  @IsString()
  @MaxLength(8)
  closeTime!: string;
}

export class MembershipSettingsSectionDto {
  @IsInt()
  @Min(0)
  @Max(BUSINESS_SETTINGS_LIMITS.MEMBERSHIP_DAYS_MAX)
  gracePeriodDays!: number;

  @IsBoolean()
  autoSuspendOnExpiry!: boolean;

  @IsInt()
  @Min(0)
  @Max(BUSINESS_SETTINGS_LIMITS.MEMBERSHIP_DAYS_MAX)
  autoSuspendAfterDays!: number;

  @IsBoolean()
  allowFreeze!: boolean;

  @IsInt()
  @Min(0)
  @Max(BUSINESS_SETTINGS_LIMITS.MEMBERSHIP_DAYS_MAX)
  maxFreezeDaysPerYear!: number;

  @IsInt()
  @Min(0)
  @Max(BUSINESS_SETTINGS_LIMITS.MEMBERSHIP_DAYS_MAX)
  reminderDaysBefore!: number;
}

export class NotificationTemplateDto {
  @Transform(clean)
  @IsString()
  @MinLength(1)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.TEMPLATE_ID_MAX)
  id!: string;

  @IsIn(BUSINESS_SETTINGS_TEMPLATE_TYPES)
  type!: BusinessSettingsTemplateType;

  @IsIn(BUSINESS_SETTINGS_TEMPLATE_CHANNELS)
  channel!: BusinessSettingsTemplateChannel;

  @Transform(clean)
  @IsOptional()
  @IsString()
  @MaxLength(BUSINESS_SETTINGS_LIMITS.TEMPLATE_SUBJECT_MAX)
  subject?: string;

  @Transform(clean)
  @IsString()
  @MinLength(1)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.TEMPLATE_BODY_MAX)
  body!: string;

  @IsArray()
  @IsString({ each: true })
  variables!: string[];

  @IsBoolean()
  isActive!: boolean;

  @Transform(clean)
  @IsString()
  @MaxLength(40)
  updatedAt!: string;
}
