// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.tenant_settings (Rules 0G, 39A, 58, 71).
// FLOW: admin-settings/settings-management -> TenantSettingEntity -> TENANT_DB.tenant_settings.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Per-tenant key-value configuration including authoritative business_timezone (Rule 71). */
@Entity({ name: 'tenant_settings' })
export class TenantSettingEntity extends BaseTenantEntity {
  @Column({ name: 'setting_key', type: 'varchar', length: 100 })
  settingKey!: string;

  @Column({ name: 'setting_value_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  settingValueJson!: Record<string, unknown>;

  @Column({ name: 'business_timezone', type: 'varchar', length: 64, default: 'Asia/Kolkata' })
  businessTimezone!: string;
}
