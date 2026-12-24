// RESPONSIBILITY: OpenAPI/Swagger response DTO classes matching canonical wire contracts (Rules 12, 82A, 116).
// FLOW: Controllers declare @ApiResponse({ type }) -> accurate OpenAPI documentation without raw entity leaks.

import { ApiProperty } from '@nestjs/swagger';

import {
  SETTINGS_BACKUP_FREQUENCIES,
  SETTINGS_DATE_FORMATS,
  SETTINGS_GST_STATE_CODES,
  SETTINGS_LANGUAGES,
  SETTINGS_TAX_RATES,
  SETTINGS_TENANT_ROLE_CODES,
  SETTINGS_TIMEZONES,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';

import type {
  AdminSettingsPayload,
  AppIntegrationSettings,
  GeneralSettings,
  GstTaxSettings,
  GymProfileSettings,
  NotificationsSettings,
  PaymentGatewaySettings,
  SettingsBackupFrequency,
  SettingsDateFormat,
  SettingsGstStateCode,
  SettingsGymOverrideWire,
  SettingsLanguage,
  SettingsRoleDefaultWire,
  SettingsRolePermissionReferenceWire,
  SettingsTaxRate,
  SettingsTenantRoleCode,
  SettingsTimezone,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

class GymProfileResponseDto implements GymProfileSettings {
  @ApiProperty() gymName!: string;
  @ApiProperty() ownerName!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() email!: string;
  @ApiProperty() address!: string;
  @ApiProperty() city!: string;
  @ApiProperty() state!: string;
  @ApiProperty() postalCode!: string;
  @ApiProperty() gstNumber!: string;
}

class NotificationsResponseDto implements NotificationsSettings {
  @ApiProperty() sms!: boolean;
  @ApiProperty() email!: boolean;
  @ApiProperty() whatsapp!: boolean;
  @ApiProperty() smsonJoin!: boolean;
  @ApiProperty() emailonJoin!: boolean;
  @ApiProperty() whatsapponJoin!: boolean;
  @ApiProperty() smsonExpiry!: boolean;
  @ApiProperty() emailonExpiry!: boolean;
  @ApiProperty() whatsapponExpiry!: boolean;
  @ApiProperty() smsonPayment!: boolean;
  @ApiProperty() emailonPayment!: boolean;
  @ApiProperty() whatsapponPayment!: boolean;
  @ApiProperty() smsonAbsence!: boolean;
  @ApiProperty() emailonAbsence!: boolean;
  @ApiProperty() whatsapponAbsence!: boolean;
  @ApiProperty() expiryReminderDays!: number;
  @ApiProperty() absenceThresholdDays!: number;
}

class AppIntegrationResponseDto implements AppIntegrationSettings {
  @ApiProperty() memberAppEnabled!: boolean;
  @ApiProperty() qrCheckInEnabled!: boolean;
  @ApiProperty() onlinePaymentsEnabled!: boolean;
  @ApiProperty() dietPlanEnabled!: boolean;
  @ApiProperty() workoutPlanEnabled!: boolean;
  @ApiProperty() progressTrackingEnabled!: boolean;
  @ApiProperty() pushNotificationsEnabled!: boolean;
  @ApiProperty() appStoreLink!: string;
  @ApiProperty() playStoreLink!: string;
  @ApiProperty({ description: 'Always masked on GET responses.' }) apiKey!: string;
  @ApiProperty() webhookUrl!: string;
}

class GstTaxResponseDto implements GstTaxSettings {
  @ApiProperty() gstNumber!: string;
  @ApiProperty() businessLegalName!: string;
  @ApiProperty({ enum: SETTINGS_TAX_RATES }) taxRate!: SettingsTaxRate;
  @ApiProperty({ enum: SETTINGS_GST_STATE_CODES }) stateCode!: SettingsGstStateCode;
  @ApiProperty() hsnCode!: string;
  @ApiProperty() showGstOnInvoice!: boolean;
  @ApiProperty() taxInclusivePricing!: boolean;
}

class PaymentGatewayResponseDto implements PaymentGatewaySettings {
  @ApiProperty() razorpayEnabled!: boolean;
  @ApiProperty() razorpayKeyId!: string;
  @ApiProperty({ description: 'Always masked on GET responses.' }) razorpayWebhookSecret!: string;
  @ApiProperty() upiEnabled!: boolean;
  @ApiProperty() upiId!: string;
  @ApiProperty() cashEnabled!: boolean;
  @ApiProperty() autoReceiptEnabled!: boolean;
  @ApiProperty() receiptPrefix!: string;
}

class GeneralResponseDto implements GeneralSettings {
  @ApiProperty({ enum: SETTINGS_TIMEZONES }) timezone!: SettingsTimezone;
  @ApiProperty({ enum: SETTINGS_LANGUAGES }) language!: SettingsLanguage;
  @ApiProperty({ enum: SETTINGS_DATE_FORMATS }) dateFormat!: SettingsDateFormat;
  @ApiProperty() sessionTimeoutMinutes!: number;
  @ApiProperty() dataRetentionMonths!: number;
  @ApiProperty() autoBackup!: boolean;
  @ApiProperty({ enum: SETTINGS_BACKUP_FREQUENCIES }) backupFrequency!: SettingsBackupFrequency;
  @ApiProperty() maintenanceMode!: boolean;
  @ApiProperty({ description: 'Read-only status owned by dedicated 2FA lifecycle.' }) twoFactorAuth!: boolean;
}

/** Swagger schema for GET fetchSettings and POST updateSettings responses. */
export class AdminSettingsResponseDto implements AdminSettingsPayload {
  @ApiProperty({ type: GymProfileResponseDto }) profile!: GymProfileResponseDto;
  @ApiProperty({ type: NotificationsResponseDto }) notifications!: NotificationsResponseDto;
  @ApiProperty({ type: AppIntegrationResponseDto }) integration!: AppIntegrationResponseDto;
  @ApiProperty({ type: GstTaxResponseDto }) gst!: GstTaxResponseDto;
  @ApiProperty({ type: PaymentGatewayResponseDto }) payment!: PaymentGatewayResponseDto;
  @ApiProperty({ type: GeneralResponseDto }) general!: GeneralResponseDto;
}

class RoleDefaultDto implements SettingsRoleDefaultWire {
  @ApiProperty({ enum: SETTINGS_TENANT_ROLE_CODES }) role!: SettingsTenantRoleCode;
  @ApiProperty({ type: Object }) permissions!: Record<string, boolean>;
}

class GymOverrideDto implements SettingsGymOverrideWire {
  @ApiProperty() gymId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty({ enum: SETTINGS_TENANT_ROLE_CODES }) role!: SettingsTenantRoleCode;
  @ApiProperty({ type: Object }) overrides!: Record<string, boolean>;
}

/** Swagger schema for GET /api/v1/admin/settings/roles-permissions responses. */
export class AdminSettingsRolesReferenceResponseDto implements SettingsRolePermissionReferenceWire {
  @ApiProperty({ type: [RoleDefaultDto] }) roleDefaults!: RoleDefaultDto[];
  @ApiProperty({ type: [GymOverrideDto] }) gymOverrides!: GymOverrideDto[];
}
