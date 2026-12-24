// RESPONSIBILITY: Declares pure TypeScript domain, persistence, and wire types for settings-management (Rules 0A.2, 31).
// FLOW: Repositories -> domain/mapper -> services -> controllers using shared local contracts.

import type {
  SETTINGS_BACKUP_FREQUENCIES,
  SETTINGS_DATE_FORMATS,
  SETTINGS_GST_STATE_CODES,
  SETTINGS_LANGUAGES,
  SETTINGS_TAX_RATES,
  SETTINGS_TENANT_ROLE_CODES,
  SETTINGS_TIMEZONES,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';

export type SettingsTaxRate = (typeof SETTINGS_TAX_RATES)[number];
export type SettingsGstStateCode = (typeof SETTINGS_GST_STATE_CODES)[number];
export type SettingsTimezone = (typeof SETTINGS_TIMEZONES)[number];
export type SettingsLanguage = (typeof SETTINGS_LANGUAGES)[number];
export type SettingsDateFormat = (typeof SETTINGS_DATE_FORMATS)[number];
export type SettingsBackupFrequency = (typeof SETTINGS_BACKUP_FREQUENCIES)[number];
export type SettingsTenantRoleCode = (typeof SETTINGS_TENANT_ROLE_CODES)[number];

/** Gym profile section contract. */
export interface GymProfileSettings {
  gymName: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  gstNumber: string;
}

/** Notification delivery matrix and thresholds section contract. */
export interface NotificationsSettings {
  sms: boolean;
  email: boolean;
  whatsapp: boolean;
  smsonJoin: boolean;
  emailonJoin: boolean;
  whatsapponJoin: boolean;
  smsonExpiry: boolean;
  emailonExpiry: boolean;
  whatsapponExpiry: boolean;
  smsonPayment: boolean;
  emailonPayment: boolean;
  whatsapponPayment: boolean;
  smsonAbsence: boolean;
  emailonAbsence: boolean;
  whatsapponAbsence: boolean;
  expiryReminderDays: number;
  absenceThresholdDays: number;
}

/** App integration section wire contract (apiKey is always masked on read). */
export interface AppIntegrationSettings {
  memberAppEnabled: boolean;
  qrCheckInEnabled: boolean;
  onlinePaymentsEnabled: boolean;
  dietPlanEnabled: boolean;
  workoutPlanEnabled: boolean;
  progressTrackingEnabled: boolean;
  pushNotificationsEnabled: boolean;
  appStoreLink: string;
  playStoreLink: string;
  apiKey: string;
  webhookUrl: string;
}

/** GST & tax configuration section contract. */
export interface GstTaxSettings {
  gstNumber: string;
  businessLegalName: string;
  taxRate: SettingsTaxRate;
  stateCode: SettingsGstStateCode;
  hsnCode: string;
  showGstOnInvoice: boolean;
  taxInclusivePricing: boolean;
}

/** Payment gateway section wire contract (razorpayWebhookSecret is always masked on read). */
export interface PaymentGatewaySettings {
  razorpayEnabled: boolean;
  razorpayKeyId: string;
  razorpayWebhookSecret: string;
  upiEnabled: boolean;
  upiId: string;
  cashEnabled: boolean;
  autoReceiptEnabled: boolean;
  receiptPrefix: string;
}

/** General workspace settings wire contract (`twoFactorAuth` is strictly read-only). */
export interface GeneralSettings {
  timezone: SettingsTimezone;
  language: SettingsLanguage;
  dateFormat: SettingsDateFormat;
  sessionTimeoutMinutes: number;
  dataRetentionMonths: number;
  autoBackup: boolean;
  backupFrequency: SettingsBackupFrequency;
  maintenanceMode: boolean;
  twoFactorAuth: boolean;
}

/** Complete 6-section aggregate returned by fetchSettings and updateSettings. */
export interface AdminSettingsPayload {
  profile: GymProfileSettings;
  notifications: NotificationsSettings;
  integration: AppIntegrationSettings;
  gst: GstTaxSettings;
  payment: PaymentGatewaySettings;
  general: GeneralSettings;
}

/** Single role-default permission matrix row (Rule 95 canonical uppercase role). */
export interface SettingsRoleDefaultWire {
  role: SettingsTenantRoleCode;
  permissions: Record<string, boolean>;
}

/** Single tenant-scoped permission override row (Rule 95 canonical uppercase role). */
export interface SettingsGymOverrideWire {
  gymId: string;
  gymName: string;
  role: SettingsTenantRoleCode;
  overrides: Record<string, boolean>;
}

/** Complete payload returned by GET /api/v1/admin/settings/roles-permissions. */
export interface SettingsRolePermissionReferenceWire {
  roleDefaults: SettingsRoleDefaultWire[];
  gymOverrides: SettingsGymOverrideWire[];
}

/** Raw row returned from TENANT_DB.tenant_settings queries. */
export interface RawTenantSettingRow {
  id: string;
  gym_id: string;
  branch_id: string | null;
  setting_key: string;
  setting_value_json: Record<string, unknown> | null;
  business_timezone: string;
  created_at: Date | string;
  updated_at: Date | string;
}

/** Raw row returned from TENANT_DB.tenant_role_permission_overrides (read-only). */
export interface RawTenantRoleOverrideRow {
  role_code: string;
  permission_key: string;
  is_allowed: boolean;
}

/** Raw role-permission catalog row read from MASTER_DB. */
export interface RawPlatformRolePermissionRow {
  role_code: string;
  permission_key: string;
  is_granted: boolean;
}

/** Idempotent mutation response envelope matching host ApiSuccess<T> contract. */
export interface IdempotentSettingsResult {
  replayed: boolean;
  statusCode: number;
  body: {
    success: true;
    message: string;
    data: AdminSettingsPayload;
    requestId: string;
  };
}
