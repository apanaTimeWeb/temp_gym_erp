// RESPONSIBILITY: Pure defaults, URL safety validator, and sanitization helpers with ZERO ORM imports (Rules 34, 46, 71).
// FLOW: DTOs/Mappers/Services -> pure domain helpers.

import {
  BUSINESS_SETTINGS_DEFAULT_LANGUAGE,
  BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
  BUSINESS_SETTINGS_WEEKDAYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

import type {
  ManagerAllSettingsWire,
  ManagerOperatingHoursDayWire,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';

/** Builds honest empty/zero defaults when no settings row has been persisted yet (zero fake gym data). */
export function buildDefaultBusinessSettings(
  businessTimezone: string = BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
): ManagerAllSettingsWire {
  const operatingHours: ManagerOperatingHoursDayWire[] = BUSINESS_SETTINGS_WEEKDAYS.map((day) => ({
    day,
    isOpen: false,
    openTime: '',
    closeTime: '',
  }));

  return {
    preferences: {
      language: BUSINESS_SETTINGS_DEFAULT_LANGUAGE,
      timezone: businessTimezone || BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
      pushNotificationsEnabled: false,
      emailDailyReports: false,
    },
    gymProfile: {
      gymName: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      phone: '',
      email: '',
    },
    operatingHours,
    membershipSettings: {
      gracePeriodDays: 0,
      autoSuspendOnExpiry: false,
      autoSuspendAfterDays: 0,
      allowFreeze: false,
      maxFreezeDaysPerYear: 0,
      reminderDaysBefore: 0,
    },
    notificationTemplates: [],
  };
}

/** Rejects javascript:/data: XSS URI schemes; permits blank strings or http(s) URLs only. */
export function isSafeOptionalHttpUrl(value: string | undefined): boolean {
  if (value === undefined) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Safe record narrowing helper avoiding unsafe type assertions. */
export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
