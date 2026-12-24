// RESPONSIBILITY: Strict class-validator DTOs for profile, notifications, and integration patches (Rules 37, 98).
// FLOW: HTTP JSON body -> ValidationPipe(whitelist, forbidNonWhitelisted) -> typed nested patch DTOs.

import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateBy,
} from 'class-validator';

import { SETTINGS_PATTERNS } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';
import {
  isSafeAppStoreUrl,
  isSafeWebhookUrl,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-security.utils';

const EMPTY_OR_GSTIN = /^$|^[A-Za-z0-9]{15}$/;

/** Partial update DTO for gym profile settings. */
export class GymProfileUpdateDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 160 })
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160)
  gymName?: string;

  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120)
  ownerName?: string;

  @ApiPropertyOptional({ pattern: '^\\d{10}$' })
  @IsOptional() @IsString() @Matches(SETTINGS_PATTERNS.PHONE_10_DIGITS, { message: 'Phone must be exactly 10 digits.' })
  phone?: string;

  @ApiPropertyOptional({ maxLength: 254 })
  @IsOptional() @IsEmail() @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional() @IsString() @MaxLength(300)
  address?: string;

  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120)
  city?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional() @IsString() @MaxLength(120)
  state?: string;

  @ApiPropertyOptional({ maxLength: 20 })
  @IsOptional() @IsString() @MaxLength(20)
  postalCode?: string;

  @ApiPropertyOptional({ description: 'Empty string or 15-character alphanumeric GSTIN.' })
  @IsOptional() @IsString() @Matches(EMPTY_OR_GSTIN, { message: 'GST number must be empty or 15 alphanumeric characters.' })
  gstNumber?: string;
}

/** Partial update DTO for notification matrix toggles and reminder thresholds. */
export class NotificationsSettingsUpdateDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() sms?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() email?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() whatsapp?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() smsonJoin?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() emailonJoin?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() whatsapponJoin?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() smsonExpiry?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() emailonExpiry?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() whatsapponExpiry?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() smsonPayment?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() emailonPayment?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() whatsapponPayment?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() smsonAbsence?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() emailonAbsence?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() whatsapponAbsence?: boolean;

  @ApiPropertyOptional({ minimum: 1, maximum: 30 })
  @IsOptional() @IsInt() @Min(1) @Max(30)
  expiryReminderDays?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 30 })
  @IsOptional() @IsInt() @Min(1) @Max(30)
  absenceThresholdDays?: number;
}

/** Partial update DTO for member app integration settings with HTTPS & SSRF checks. */
export class AppIntegrationSettingsUpdateDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() memberAppEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() qrCheckInEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() onlinePaymentsEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() dietPlanEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() workoutPlanEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() progressTrackingEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() pushNotificationsEnabled?: boolean;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional() @IsString() @MaxLength(500)
  @ValidateBy({
    name: 'isSafeAppStoreUrl',
    validator: {
      validate: (value: unknown): boolean => typeof value === 'string' && isSafeAppStoreUrl(value),
      defaultMessage: (): string => 'appStoreLink must be an HTTPS URL without embedded credentials.',
    },
  })
  appStoreLink?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional() @IsString() @MaxLength(500)
  @ValidateBy({
    name: 'isSafePlayStoreUrl',
    validator: {
      validate: (value: unknown): boolean => typeof value === 'string' && isSafeAppStoreUrl(value),
      defaultMessage: (): string => 'playStoreLink must be an HTTPS URL without embedded credentials.',
    },
  })
  playStoreLink?: string;

  @ApiPropertyOptional({ maxLength: 512, description: 'Masked bullet values preserve existing encrypted secret.' })
  @IsOptional() @IsString() @MaxLength(512)
  apiKey?: string;

  @ApiPropertyOptional({ maxLength: 500, description: 'Public HTTPS webhook endpoint only (SSRF-guarded).' })
  @IsOptional() @IsString() @MaxLength(500)
  @ValidateBy({
    name: 'isSafeWebhookUrl',
    validator: {
      validate: (value: unknown): boolean => typeof value === 'string' && isSafeWebhookUrl(value),
      defaultMessage: (): string => 'webhookUrl must be a public HTTPS URL without embedded credentials.',
    },
  })
  webhookUrl?: string;
}
