// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_feature_flags (Rules 39A, 58, 60, 100, 115).
// FLOW: platform-configuration-features-management -> PlatformFeatureFlagEntity -> dual partial unique indexes.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Global (gym_id IS NULL) or tenant-scoped canary override feature flag table in MASTER_DB. */
@Entity({ name: 'platform_feature_flags' })
export class PlatformFeatureFlagEntity extends BaseMasterEntity {
  @Column({ name: 'flag_key', type: 'varchar', length: 100, comment: 'Stable slug flag key' })
  flagKey!: string;

  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'NULL=global, UUID=gym override',
  })
  gymId!: string | null;

  @Column({
    name: 'is_enabled',
    type: 'boolean',
    default: false,
    comment: 'Effective toggle state',
  })
  isEnabled!: boolean;

  @Column({ name: 'description', type: 'varchar', length: 240, nullable: true, comment: 'Summary' })
  description!: string | null;

  @Column({
    name: 'config_json',
    type: 'jsonb',
    default: () => "'{}'::jsonb",
    comment: 'Flag metadata JSON (e.g. display name)',
  })
  configJson!: Record<string, unknown>;
}
