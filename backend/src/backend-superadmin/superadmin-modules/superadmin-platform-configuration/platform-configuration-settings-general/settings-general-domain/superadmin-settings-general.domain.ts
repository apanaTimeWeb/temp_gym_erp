// RESPONSIBILITY: Pure domain model, sensitivity detector, typed value coercion, and governance classifier (Rules 53, 89).
// FLOW: ReadRepo/Orchestrator -> PlatformSettingDomainModel / pure helpers -> zero NestJS/DB dependencies.

import {
  SENSITIVE_GOVERNANCE_STATUS,
  SUPERADMIN_SETTINGS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-constants/superadmin-settings-general.constants';

import type {
  PlatformSettingDataType,
  SettingsGovernanceOverviewWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';

/** Pure domain aggregate representing one MASTER_DB.platform_settings entry. */
export class PlatformSettingDomainModel {
  constructor(
    readonly id: string,
    readonly key: string,
    readonly valueJson: Record<string, unknown>,
    readonly description: string | null,
    readonly category: string,
    readonly dataType: PlatformSettingDataType,
    readonly isSensitiveFlag: boolean,
    readonly hasEncryptedValue: boolean,
    readonly createdAt: Date,
    readonly updatedAt: Date,
  ) {}

  /** True when either explicit DB flag or key regex classifies this setting as secret-bearing. */
  get isSensitive(): boolean {
    return this.isSensitiveFlag || isSensitiveSettingKey(this.key);
  }
}

/** Matches FE isSensitivePlatformSettingKey() identically (Rule 53 write-only protection). */
export function isSensitiveSettingKey(key: string): boolean {
  return SUPERADMIN_SETTINGS_LIMITS.SENSITIVE_KEY_PATTERN.test(key);
}

/** Normalizes DB data_type string strictly into the approved union. */
export function normalizeSettingDataType(raw: string): PlatformSettingDataType {
  if (raw === 'number' || raw === 'boolean') return raw;
  return 'string';
}

/** Validates user-submitted value against target dataType and secret non-empty constraint. */
export function isSettingValueValid(
  dataType: PlatformSettingDataType,
  value: string,
  isSensitive: boolean,
): boolean {
  if (isSensitive) return value.trim().length > 0;
  if (dataType === 'number') return value.trim().length > 0 && Number.isFinite(Number(value));
  if (dataType === 'boolean') return value === 'true' || value === 'false';
  return typeof value === 'string';
}

function isPlainJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Converts validated string input into JSONB value while preserving backward-compatible keys (e.g. taxRate). */
export function buildUpdatedSettingJson(
  existing: Record<string, unknown> | null,
  dataType: PlatformSettingDataType,
  value: string,
): Record<string, unknown> {
  const base: Record<string, unknown> = isPlainJsonObject(existing) ? { ...existing } : {};
  const typedValue: string | number | boolean =
    dataType === 'number' ? Number(value) : dataType === 'boolean' ? value === 'true' : value;
  const next: Record<string, unknown> = { ...base, value: typedValue };
  if (dataType === 'number' && typeof base.taxRate === 'number') {
    next.taxRate = typedValue;
  }
  return next;
}

/** Extracts safe display string for non-sensitive settings; always returns '' for sensitive keys. */
export function extractSettingDisplayValue(model: PlatformSettingDomainModel): string {
  if (model.isSensitive) return '';
  const json: unknown = model.valueJson;
  if (json === null || json === undefined) return '';
  if (!isPlainJsonObject(json)) {
    return Array.isArray(json) ? JSON.stringify(json) : String(json);
  }
  if (Object.prototype.hasOwnProperty.call(json, 'value') && json.value !== undefined) {
    return json.value === null ? '' : String(json.value);
  }
  if (Object.prototype.hasOwnProperty.call(json, 'taxRate') && json.taxRate !== undefined) {
    return String(json.taxRate);
  }
  return Object.keys(json).length > 0 ? JSON.stringify(json) : '';
}

/** Groups real settings into the 4 governance buckets without leaking secret values or ciphertext. */
export function buildGovernanceBuckets(
  models: readonly PlatformSettingDomainModel[],
): SettingsGovernanceOverviewWire {
  const result: SettingsGovernanceOverviewWire = {
    billing: [],
    security: [],
    data: [],
    communication: [],
  };
  for (const model of models) {
    const value = model.isSensitive
      ? model.hasEncryptedValue
        ? SENSITIVE_GOVERNANCE_STATUS.CONFIGURED
        : SENSITIVE_GOVERNANCE_STATUS.NOT_CONFIGURED
      : extractSettingDisplayValue(model);
    const entry = { label: model.key, value };
    const cat = model.category.trim().toLowerCase();
    if (cat === 'billing' || cat === 'business' || cat === 'limits') result.billing.push(entry);
    else if (cat === 'security' || cat === 'integrations') result.security.push(entry);
    else if (cat === 'communication' || cat === 'notifications') result.communication.push(entry);
    else result.data.push(entry);
  }
  return result;
}
