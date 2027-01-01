// RESPONSIBILITY: Pure mapper converting DB rows into secret-masked AdminSettingsPayload and role references (Rules 35, 39B, 95).
// FLOW: Repositories -> AdminSettingsManagementMapper -> Services/Controllers (zero secret or raw entity leakage).

import {
  SETTINGS_BACKUP_FREQUENCIES, SETTINGS_DATE_FORMATS, SETTINGS_GST_STATE_CODES, SETTINGS_LANGUAGES,
  SETTINGS_SECRET_STORAGE_KEYS, SETTINGS_TAX_RATES, SETTINGS_TENANT_ROLE_CODES, SETTINGS_TIMEZONES,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';
import {
  createDefaultAdminSettings, pickAllowed,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-domain/admin-settings-management.domain';
import { maskSecretValue } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-security.utils';

import type {
  AdminSettingsPayload, RawPlatformRolePermissionRow, RawTenantRoleOverrideRow, RawTenantSettingRow,
  SettingsRolePermissionReferenceWire, SettingsTenantRoleCode,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

const asRec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (r: Record<string, unknown>, k: string, fb = ''): string => (typeof r[k] === 'string' ? (r[k] as string) : fb);
const bool = (r: Record<string, unknown>, k: string, fb = false): boolean => (typeof r[k] === 'boolean' ? (r[k] as boolean) : fb);
const int = (r: Record<string, unknown>, k: string, fb: number): number =>
  typeof r[k] === 'number' && Number.isFinite(r[k]) ? Math.trunc(r[k] as number) : fb;
const isRole = (v: string): v is SettingsTenantRoleCode => (SETTINGS_TENANT_ROLE_CODES as readonly string[]).includes(v);

function decryptAndMask(raw: Record<string, unknown>, storageKey: string, decrypt: (c: string) => string): string {
  const cipher = raw[storageKey];
  return typeof cipher === 'string' && cipher.length > 0 ? maskSecretValue(decrypt(cipher)) : '';
}

function groupByRole<T extends { role_code: string; permission_key: string }>(
  rows: readonly T[],
  readFlag: (row: T) => boolean,
): Map<SettingsTenantRoleCode, Record<string, boolean>> {
  const map = new Map<SettingsTenantRoleCode, Record<string, boolean>>();
  for (const row of rows) {
    const code = row.role_code.toUpperCase();
    if (!isRole(code)) continue;
    const entry = map.get(code) ?? {};
    entry[row.permission_key] = readFlag(row);
    map.set(code, entry);
  }
  return map;
}

/** Maps active TENANT_DB.tenant_settings rows into a masked 6-section payload (defaults for unset keys). */
export function mapSettingRowsToPayload(
  rows: readonly RawTenantSettingRow[],
  decrypt: (cipher: string) => string,
): AdminSettingsPayload {
  const out = createDefaultAdminSettings();
  const byKey = new Map(rows.map((row) => [row.setting_key, row]));
  const p = asRec(byKey.get('profile')?.setting_value_json);
  out.profile = {
    gymName: str(p, 'gymName'), ownerName: str(p, 'ownerName'), phone: str(p, 'phone'), email: str(p, 'email'),
    address: str(p, 'address'), city: str(p, 'city'), state: str(p, 'state'), postalCode: str(p, 'postalCode'), gstNumber: str(p, 'gstNumber'),
  };
  const n = asRec(byKey.get('notifications')?.setting_value_json);
  out.notifications = {
    sms: bool(n, 'sms'), email: bool(n, 'email'), whatsapp: bool(n, 'whatsapp'),
    smsonJoin: bool(n, 'smsonJoin'), emailonJoin: bool(n, 'emailonJoin'), whatsapponJoin: bool(n, 'whatsapponJoin'),
    smsonExpiry: bool(n, 'smsonExpiry'), emailonExpiry: bool(n, 'emailonExpiry'), whatsapponExpiry: bool(n, 'whatsapponExpiry'),
    smsonPayment: bool(n, 'smsonPayment'), emailonPayment: bool(n, 'emailonPayment'), whatsapponPayment: bool(n, 'whatsapponPayment'),
    smsonAbsence: bool(n, 'smsonAbsence'), emailonAbsence: bool(n, 'emailonAbsence'), whatsapponAbsence: bool(n, 'whatsapponAbsence'),
    expiryReminderDays: int(n, 'expiryReminderDays', 7), absenceThresholdDays: int(n, 'absenceThresholdDays', 3),
  };
  const i = asRec(byKey.get('integration')?.setting_value_json);
  out.integration = {
    memberAppEnabled: bool(i, 'memberAppEnabled'), qrCheckInEnabled: bool(i, 'qrCheckInEnabled'),
    onlinePaymentsEnabled: bool(i, 'onlinePaymentsEnabled'), dietPlanEnabled: bool(i, 'dietPlanEnabled'),
    workoutPlanEnabled: bool(i, 'workoutPlanEnabled'), progressTrackingEnabled: bool(i, 'progressTrackingEnabled'),
    pushNotificationsEnabled: bool(i, 'pushNotificationsEnabled'),
    appStoreLink: str(i, 'appStoreLink'), playStoreLink: str(i, 'playStoreLink'), webhookUrl: str(i, 'webhookUrl'),
    apiKey: decryptAndMask(i, SETTINGS_SECRET_STORAGE_KEYS.API_KEY_ENCRYPTED, decrypt),
  };
  const g = asRec(byKey.get('gst')?.setting_value_json);
  out.gst = {
    gstNumber: str(g, 'gstNumber'), businessLegalName: str(g, 'businessLegalName'),
    taxRate: pickAllowed(g.taxRate, SETTINGS_TAX_RATES, '18'), stateCode: pickAllowed(g.stateCode, SETTINGS_GST_STATE_CODES, '27'),
    hsnCode: str(g, 'hsnCode'), showGstOnInvoice: bool(g, 'showGstOnInvoice', true), taxInclusivePricing: bool(g, 'taxInclusivePricing'),
  };
  const pay = asRec(byKey.get('payment')?.setting_value_json);
  out.payment = {
    razorpayEnabled: bool(pay, 'razorpayEnabled'), razorpayKeyId: str(pay, 'razorpayKeyId'),
    razorpayWebhookSecret: decryptAndMask(pay, SETTINGS_SECRET_STORAGE_KEYS.WEBHOOK_SECRET_ENCRYPTED, decrypt),
    upiEnabled: bool(pay, 'upiEnabled'), upiId: str(pay, 'upiId'),
    cashEnabled: bool(pay, 'cashEnabled', true), autoReceiptEnabled: bool(pay, 'autoReceiptEnabled', true), receiptPrefix: str(pay, 'receiptPrefix'),
  };
  const genRow = byKey.get('general');
  const gen = asRec(genRow?.setting_value_json);
  out.general = {
    timezone: pickAllowed(gen.timezone ?? genRow?.business_timezone, SETTINGS_TIMEZONES, 'Asia/Kolkata'),
    language: pickAllowed(gen.language, SETTINGS_LANGUAGES, 'en'), dateFormat: pickAllowed(gen.dateFormat, SETTINGS_DATE_FORMATS, 'DD/MM/YYYY'),
    sessionTimeoutMinutes: int(gen, 'sessionTimeoutMinutes', 60), dataRetentionMonths: int(gen, 'dataRetentionMonths', 24),
    autoBackup: bool(gen, 'autoBackup'), backupFrequency: pickAllowed(gen.backupFrequency, SETTINGS_BACKUP_FREQUENCIES, 'daily'),
    maintenanceMode: bool(gen, 'maintenanceMode'), twoFactorAuth: bool(gen, 'twoFactorAuth'),
  };
  return out;
}

/** Maps MASTER_DB role defaults + TENANT_DB overrides using canonical uppercase role codes (Rule 95). */
export function mapRolePermissionReference(
  gymId: string,
  gymName: string,
  defaults: readonly RawPlatformRolePermissionRow[],
  overrides: readonly RawTenantRoleOverrideRow[],
): SettingsRolePermissionReferenceWire {
  const roleDefaults = Array.from(groupByRole(defaults, (r) => Boolean(r.is_granted)).entries()).map(
    ([role, permissions]) => ({ role, permissions }),
  );
  const gymOverrides = Array.from(groupByRole(overrides, (r) => Boolean(r.is_allowed)).entries()).map(
    ([role, map]) => ({ gymId, gymName, role, overrides: map }),
  );
  return { roleDefaults, gymOverrides };
}
