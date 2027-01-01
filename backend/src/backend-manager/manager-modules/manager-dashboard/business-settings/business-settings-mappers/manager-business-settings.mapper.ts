// RESPONSIBILITY: Pure mapper assembling ManagerAllSettingsWire from TENANT_DB.tenant_settings rows (Rules 34, 71).
// FLOW: QueryService/Orchestrator -> mapRowsToBusinessSettings() -> ApiSuccess<ManagerAllSettingsWire>.

import {
  BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
  BUSINESS_SETTINGS_SECTION_KEYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';
import {
  asRecord,
  buildDefaultBusinessSettings,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-domain/manager-business-settings.domain';

import type {
  ManagerAllSettingsWire,
  ManagerGymProfileWire,
  ManagerMembershipSettingsWire,
  ManagerNotificationTemplateWire,
  ManagerOperatingHoursDayWire,
  ManagerSettingsPreferencesWire,
  RawBusinessSettingRow,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';

/** Assembles complete settings object merging stored section rows over honest empty/zero defaults. */
export function mapRowsToBusinessSettings(
  rows: readonly RawBusinessSettingRow[],
): ManagerAllSettingsWire {
  const byKey = new Map<string, RawBusinessSettingRow>();
  let latestTzRow: { tz: string; ts: number } | null = null;
  for (const row of rows) {
    byKey.set(row.setting_key, row);
    const trimmed = row.business_timezone?.trim();
    if (!trimmed) continue;
    const parsedTs = row.updated_at ? new Date(row.updated_at).getTime() : 0;
    const ts = Number.isFinite(parsedTs) ? parsedTs : 0;
    if (!latestTzRow || ts >= latestTzRow.ts) {
      latestTzRow = { tz: trimmed, ts };
    }
  }

  const prefsRow = byKey.get(BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES);
  const authoritativeTz =
    prefsRow?.business_timezone?.trim() ||
    latestTzRow?.tz ||
    BUSINESS_SETTINGS_DEFAULT_TIMEZONE;

  const base = buildDefaultBusinessSettings(authoritativeTz);
  const profileRow = byKey.get(BUSINESS_SETTINGS_SECTION_KEYS.GYM_PROFILE);
  const hoursRow = byKey.get(BUSINESS_SETTINGS_SECTION_KEYS.OPERATING_HOURS);
  const membershipRow = byKey.get(BUSINESS_SETTINGS_SECTION_KEYS.MEMBERSHIP_SETTINGS);
  const templatesRow = byKey.get(BUSINESS_SETTINGS_SECTION_KEYS.NOTIFICATION_TEMPLATES);

  const hoursArr = asRecord(hoursRow?.setting_value_json).items;
  const templatesArr = asRecord(templatesRow?.setting_value_json).items;

  return {
    preferences: prefsRow?.setting_value_json
      ? ({ ...base.preferences, ...asRecord(prefsRow.setting_value_json), timezone: authoritativeTz } as ManagerSettingsPreferencesWire)
      : base.preferences,
    gymProfile: profileRow?.setting_value_json
      ? ({ ...base.gymProfile, ...asRecord(profileRow.setting_value_json) } as ManagerGymProfileWire)
      : base.gymProfile,
    operatingHours: Array.isArray(hoursArr)
      ? (hoursArr as ManagerOperatingHoursDayWire[])
      : base.operatingHours,
    membershipSettings: membershipRow?.setting_value_json
      ? ({ ...base.membershipSettings, ...asRecord(membershipRow.setting_value_json) } as ManagerMembershipSettingsWire)
      : base.membershipSettings,
    notificationTemplates: Array.isArray(templatesArr)
      ? (templatesArr as ManagerNotificationTemplateWire[])
      : base.notificationTemplates,
  };
}
