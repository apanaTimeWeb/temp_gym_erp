// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_settings (Rules 39A, 58).
// FLOW: platform-configuration-settings-general -> PlatformSettingEntity.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Global platform key-value JSON configuration table. */
@Entity({ name: 'platform_settings' })
export class PlatformSettingEntity extends BaseMasterEntity {
  @Column({ name: 'setting_key', type: 'varchar', length: 100 })
  settingKey!: string;

  @Column({ name: 'setting_value_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  settingValueJson!: Record<string, unknown>;

  @Column({ name: 'description', type: 'varchar', length: 240, nullable: true })
  description!: string | null;
}
