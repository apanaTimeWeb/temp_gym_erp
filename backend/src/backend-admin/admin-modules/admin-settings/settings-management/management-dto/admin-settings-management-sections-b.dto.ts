// RESPONSIBILITY: Strict class-validator DTOs for gst, payment, and general patches (Rules 37, 98; omits twoFactorAuth).
// FLOW: HTTP JSON body -> ValidationPipe(whitelist, forbidNonWhitelisted) -> typed nested patch DTOs.

import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  SETTINGS_BACKUP_FREQUENCIES,
  SETTINGS_DATE_FORMATS,
  SETTINGS_GST_STATE_CODES,
  SETTINGS_LANGUAGES,
  SETTINGS_TAX_RATES,
  SETTINGS_TIMEZONES,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';

import type {
  SettingsBackupFrequency,
  SettingsDateFormat,
  SettingsGstStateCode,
  SettingsLanguage,
  SettingsTaxRate,
  SettingsTimezone,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

const EMPTY_OR_GSTIN = /^$|^[A-Za-z0-9]{15}$/;

/** Partial update DTO for GST and tax configuration. */
export class GstTaxSettingsUpdateDto {
  @ApiPropertyOptional({ description: 'Empty string or 15-character alphanumeric GSTIN.' })
  @IsOptional() @IsString() @Matches(EMPTY_OR_GSTIN, { message: 'GST number must be empty or 15 alphanumeric characters.' })
  gstNumber?: string;

  @ApiPropertyOptional({ maxLength: 200 }) @IsOptional() @IsString() @MaxLength(200)
  businessLegalName?: string;

  @ApiPropertyOptional({ enum: SETTINGS_TAX_RATES }) @IsOptional() @IsIn(SETTINGS_TAX_RATES)
  taxRate?: SettingsTaxRate;

  @ApiPropertyOptional({ enum: SETTINGS_GST_STATE_CODES }) @IsOptional() @IsIn(SETTINGS_GST_STATE_CODES)
  stateCode?: SettingsGstStateCode;

  @ApiPropertyOptional({ maxLength: 20 }) @IsOptional() @IsString() @MaxLength(20)
  hsnCode?: string;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() showGstOnInvoice?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() taxInclusivePricing?: boolean;
}

/** Partial update DTO for payment gateway configuration (webhook secret encrypted at rest). */
export class PaymentGatewaySettingsUpdateDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() razorpayEnabled?: boolean;
  @ApiPropertyOptional({ maxLength: 160 }) @IsOptional() @IsString() @MaxLength(160) razorpayKeyId?: string;
  @ApiPropertyOptional({ maxLength: 512, description: 'Masked bullet values preserve existing encrypted webhook secret.' })
  @IsOptional() @IsString() @MaxLength(512)
  razorpayWebhookSecret?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() upiEnabled?: boolean;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) upiId?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() cashEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() autoReceiptEnabled?: boolean;
  @ApiPropertyOptional({ maxLength: 6 }) @IsOptional() @IsString() @MaxLength(6) receiptPrefix?: string;
}

/** Partial update DTO for general preferences (`twoFactorAuth` strictly omitted — read-only). */
export class GeneralSettingsUpdateDto {
  @ApiPropertyOptional({ enum: SETTINGS_TIMEZONES }) @IsOptional() @IsIn(SETTINGS_TIMEZONES)
  timezone?: SettingsTimezone;

  @ApiPropertyOptional({ enum: SETTINGS_LANGUAGES }) @IsOptional() @IsIn(SETTINGS_LANGUAGES)
  language?: SettingsLanguage;

  @ApiPropertyOptional({ enum: SETTINGS_DATE_FORMATS }) @IsOptional() @IsIn(SETTINGS_DATE_FORMATS)
  dateFormat?: SettingsDateFormat;

  @ApiPropertyOptional({ minimum: 15, maximum: 480 }) @IsOptional() @IsInt() @Min(15) @Max(480)
  sessionTimeoutMinutes?: number;

  @ApiPropertyOptional({ minimum: 6, maximum: 120 }) @IsOptional() @IsInt() @Min(6) @Max(120)
  dataRetentionMonths?: number;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() autoBackup?: boolean;

  @ApiPropertyOptional({ enum: SETTINGS_BACKUP_FREQUENCIES }) @IsOptional() @IsIn(SETTINGS_BACKUP_FREQUENCIES)
  backupFrequency?: SettingsBackupFrequency;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() maintenanceMode?: boolean;
}
