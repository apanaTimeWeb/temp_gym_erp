// RESPONSIBILITY: Declares TypeScript wire, section, SQL row, and audit contracts for business-settings.
// FLOW: Repos -> Domain/Mappers -> Services -> Controllers -> ApiSuccess<ManagerAllSettingsWire>.

import type {
  ALL_BUSINESS_SETTINGS_SECTION_KEYS,
  BUSINESS_SETTINGS_TEMPLATE_CHANNELS,
  BUSINESS_SETTINGS_TEMPLATE_TYPES,
  BUSINESS_SETTINGS_WEEKDAYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

export type BusinessSettingsSectionKey = (typeof ALL_BUSINESS_SETTINGS_SECTION_KEYS)[number];
export type BusinessSettingsWeekday = (typeof BUSINESS_SETTINGS_WEEKDAYS)[number];
export type BusinessSettingsTemplateType = (typeof BUSINESS_SETTINGS_TEMPLATE_TYPES)[number];
export type BusinessSettingsTemplateChannel = (typeof BUSINESS_SETTINGS_TEMPLATE_CHANNELS)[number];

export interface ManagerSettingsPreferencesWire {
  language: string;
  timezone: string;
  pushNotificationsEnabled: boolean;
  emailDailyReports: boolean;
}

export interface ManagerGymProfileWire {
  gymName: string;
  logoUrl?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website?: string;
  gstin?: string;
}

export interface ManagerOperatingHoursDayWire {
  day: BusinessSettingsWeekday;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface ManagerMembershipSettingsWire {
  gracePeriodDays: number;
  autoSuspendOnExpiry: boolean;
  autoSuspendAfterDays: number;
  allowFreeze: boolean;
  maxFreezeDaysPerYear: number;
  reminderDaysBefore: number;
}

export interface ManagerNotificationTemplateWire {
  id: string;
  type: BusinessSettingsTemplateType;
  channel: BusinessSettingsTemplateChannel;
  subject?: string;
  body: string;
  variables: string[];
  isActive: boolean;
  updatedAt: string;
}

/** Complete wire payload matching frontend managerAllSettingsSchema 1:1. */
export interface ManagerAllSettingsWire {
  preferences: ManagerSettingsPreferencesWire;
  gymProfile: ManagerGymProfileWire;
  operatingHours: ManagerOperatingHoursDayWire[];
  membershipSettings: ManagerMembershipSettingsWire;
  notificationTemplates: ManagerNotificationTemplateWire[];
}

/** Raw SQL row shape returned from TENANT_DB.tenant_settings. */
export interface RawBusinessSettingRow {
  setting_key: string;
  setting_value_json: Record<string, unknown> | null;
  business_timezone: string;
  updated_at: Date | string;
}

/** Redacted atomic audit + outbox input. */
export interface BusinessSettingsAuditInput {
  gymId: string;
  branchId: string;
  actorId: string;
  actorRole: string;
  correlationId: string;
  updatedSections: readonly BusinessSettingsSectionKey[];
}
