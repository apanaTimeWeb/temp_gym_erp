// RESPONSIBILITY: TypeScript wire, governance, raw SQL, and idempotency types for settings-general (Rule 67).
// FLOW: ReadRepo/WriteRepo -> Domain -> Mapper -> Controllers.

/** Allowed typed setting values matching FE PlatformSettingSchema and DB CHECK constraint. */
export type PlatformSettingDataType = 'string' | 'number' | 'boolean';

/** Exact wire payload matching FE PlatformSettingSchema (secret values always redacted to ''). */
export interface PlatformSettingWire {
  readonly id: string;
  readonly key: string;
  readonly value: string;
  readonly description: string;
  readonly category: string;
  readonly dataType: PlatformSettingDataType;
}

/** Label/value item matching FE SuperadminPlatformConfigurationSettingsV1DataSchema. */
export interface SettingsGovernanceItemWire {
  readonly label: string;
  readonly value: string;
}

/** Real DB-backed governance summary payload matching FE V1 contract schema. */
export interface SettingsGovernanceOverviewWire {
  readonly billing: SettingsGovernanceItemWire[];
  readonly security: SettingsGovernanceItemWire[];
  readonly data: SettingsGovernanceItemWire[];
  readonly communication: SettingsGovernanceItemWire[];
}

/** Raw SQL projection for MASTER_DB.platform_settings rows. */
export interface RawPlatformSettingRow {
  readonly id: string;
  readonly setting_key: string;
  readonly setting_value_json: Record<string, unknown> | null;
  readonly description: string | null;
  readonly category: string;
  readonly data_type: string;
  readonly is_sensitive: boolean;
  readonly value_encrypted: string | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

/** Envelope returned by durable idempotent command orchestrator operations. */
export interface IdempotentSettingsCommandResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
