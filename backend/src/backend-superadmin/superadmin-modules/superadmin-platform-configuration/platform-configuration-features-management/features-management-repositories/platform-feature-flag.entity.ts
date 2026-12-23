// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_feature_flags (Rules 39A, 58, 60, 100).
// FLOW: platform-configuration-features-management -> PlatformFeatureFlagEntity -> dual partial unique indexes.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Global (gym_id IS NULL) or tenant-scoped feature flag table. */
@Entity({ name: 'platform_feature_flags' })
export class PlatformFeatureFlagEntity extends BaseMasterEntity {
  @Column({ name: 'flag_key', type: 'varchar', length: 100 })
  flagKey!: string;

  @Column({ name: 'gym_id', type: 'uuid', nullable: true })
  gymId!: string | null;

  @Column({ name: 'is_enabled', type: 'boolean', default: false })
  isEnabled!: boolean;

  @Column({ name: 'description', type: 'varchar', length: 240, nullable: true })
  description!: string | null;

  @Column({ name: 'config_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  configJson!: Record<string, unknown>;
}
