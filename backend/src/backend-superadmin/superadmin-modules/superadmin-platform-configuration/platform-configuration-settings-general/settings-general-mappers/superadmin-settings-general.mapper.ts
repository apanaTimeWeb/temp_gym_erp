// RESPONSIBILITY: Maps RawPlatformSettingRow <-> PlatformSettingDomainModel <-> redacted PlatformSettingWire (Rules 53, 75).
// FLOW: ReadRepo -> toDomain() -> QueryService/Orchestrator -> toWire() (sensitive values strictly '').

import {
  extractSettingDisplayValue,
  normalizeSettingDataType,
  PlatformSettingDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-domain/superadmin-settings-general.domain';

import type {
  PlatformSettingWire,
  RawPlatformSettingRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';

/** Pure static mapper enforcing secret redaction across every read and mutation wire response. */
export class SuperadminSettingsGeneralMapper {
  /** Hydrates domain model from raw PostgreSQL row without carrying raw ciphertext. */
  static toDomain(row: RawPlatformSettingRow): PlatformSettingDomainModel {
    return new PlatformSettingDomainModel(
      row.id,
      row.setting_key,
      row.setting_value_json ?? {},
      row.description,
      row.category,
      normalizeSettingDataType(row.data_type),
      Boolean(row.is_sensitive),
      typeof row.value_encrypted === 'string' && row.value_encrypted.length > 0,
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }

  /** Converts domain model into FE-contract wire object (sensitive value ALWAYS ''). */
  static toWire(model: PlatformSettingDomainModel): PlatformSettingWire {
    return {
      id: model.id,
      key: model.key,
      value: extractSettingDisplayValue(model),
      description: model.description ?? '',
      category: model.category,
      dataType: model.dataType,
    };
  }
}
