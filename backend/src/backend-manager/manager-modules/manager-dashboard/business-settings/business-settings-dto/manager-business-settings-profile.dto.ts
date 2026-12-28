// RESPONSIBILITY: Nested DTOs for preferences and gymProfile sections with XSS sanitization (Rules 37, 46, 75).
// FLOW: UpdateBusinessSettingsDto -> ValidationPipe -> Orchestrator.

import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { BUSINESS_SETTINGS_LIMITS } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

const clean = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

export class PreferencesSectionDto {
  @Transform(clean)
  @IsString()
  @MinLength(2)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.LANGUAGE_MAX)
  language!: string;

  @Transform(clean)
  @IsString()
  @MinLength(1)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.TIMEZONE_MAX)
  timezone!: string;

  @IsBoolean()
  pushNotificationsEnabled!: boolean;

  @IsBoolean()
  emailDailyReports!: boolean;
}

export class GymProfileSectionDto {
  @Transform(clean)
  @IsString()
  @MinLength(1)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.GYM_NAME_MAX)
  gymName!: string;

  @Transform(clean)
  @IsOptional()
  @IsString()
  @MaxLength(BUSINESS_SETTINGS_LIMITS.LOGO_URL_MAX)
  logoUrl?: string;

  @Transform(clean)
  @IsString()
  @MinLength(1)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.ADDRESS_MAX)
  address!: string;

  @Transform(clean)
  @IsString()
  @MinLength(1)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.CITY_STATE_MAX)
  city!: string;

  @Transform(clean)
  @IsString()
  @MinLength(1)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.CITY_STATE_MAX)
  state!: string;

  @Transform(clean)
  @IsString()
  @MinLength(BUSINESS_SETTINGS_LIMITS.PINCODE_MIN)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.PINCODE_MAX)
  pincode!: string;

  @Transform(clean)
  @IsString()
  @MinLength(BUSINESS_SETTINGS_LIMITS.PHONE_MIN)
  @MaxLength(BUSINESS_SETTINGS_LIMITS.PHONE_MAX)
  phone!: string;

  @Transform(clean)
  @IsEmail()
  @MaxLength(BUSINESS_SETTINGS_LIMITS.EMAIL_MAX)
  email!: string;

  @Transform(clean)
  @IsOptional()
  @IsString()
  @MaxLength(BUSINESS_SETTINGS_LIMITS.WEBSITE_MAX)
  website?: string;

  @Transform(clean)
  @IsOptional()
  @IsString()
  @MaxLength(BUSINESS_SETTINGS_LIMITS.GSTIN_MAX)
  gstin?: string;
}
