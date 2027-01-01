// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_settings (Rules 39A, 53, 58, 115).
// FLOW: platform-configuration-settings-general -> PlatformSettingEntity (read-only joins by Units 09/12).

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Global platform key-value configuration table with AES-256-GCM storage for sensitive keys. */
@Entity({ name: 'platform_settings' })
export class PlatformSettingEntity extends BaseMasterEntity {
  @Column({
    name: 'setting_key',
    type: 'varchar',
    length: 100,
    comment: 'Unique active setting key identifier (UQ_plat_settings_key_active).',
  })
  settingKey!: string;

  @Column({
    name: 'setting_value_json',
    type: 'jsonb',
    default: () => "'{}'::jsonb",
    comment: 'Non-sensitive JSON value; cleared to {} when is_sensitive is true.',
  })
  settingValueJson!: Record<string, unknown>;

  @Column({
    name: 'description',
    type: 'varchar',
    length: 240,
    nullable: true,
    comment: 'Human-readable description rendered beside the setting input.',
  })
  description!: string | null;

  @Column({
    name: 'category',
    type: 'varchar',
    length: 60,
    default: 'General',
    comment: 'UI and governance grouping category (e.g. System, Limits, Business).',
  })
  category!: string;

  @Column({
    name: 'data_type',
    type: 'varchar',
    length: 20,
    default: 'string',
    comment: 'Strict value coercion type: string, number, or boolean.',
  })
  dataType!: 'string' | 'number' | 'boolean';

  @Column({
    name: 'is_sensitive',
    type: 'boolean',
    default: false,
    comment: 'When true, value is write-only AES-256-GCM ciphertext and redacted on read.',
  })
  isSensitive!: boolean;

  @Column({
    name: 'value_encrypted',
    type: 'text',
    nullable: true,
    comment: 'Key-versioned AES-256-GCM ciphertext populated only for sensitive settings.',
  })
  valueEncrypted!: string | null;
}
