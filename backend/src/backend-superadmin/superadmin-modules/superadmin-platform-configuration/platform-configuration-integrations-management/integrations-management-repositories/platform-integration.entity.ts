// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_integrations with encrypted secret column (Rules 39A, 53, 58, 115).
// FLOW: integrations-management -> PlatformIntegrationEntity -> MASTER_DB.platform_integrations.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Third-party platform integration registry (API secrets encrypted via AES-256-GCM — Rule 53). */
@Entity({ name: 'platform_integrations' })
export class PlatformIntegrationEntity extends BaseMasterEntity {
  @Column({ name: 'provider_key', type: 'varchar', length: 64, comment: 'Unique provider slug' })
  providerKey!: string;

  @Column({ name: 'display_name', type: 'varchar', length: 120, comment: 'UI display label' })
  displayName!: string;

  @Column({ name: 'is_enabled', type: 'boolean', default: false, comment: 'Operational flag' })
  isEnabled!: boolean;

  @Column({
    name: 'config_json',
    type: 'jsonb',
    default: () => "'{}'::jsonb",
    comment: 'Non-secret provider configuration & health metadata JSON',
  })
  configJson!: Record<string, unknown>;

  @Column({
    name: 'api_secret_encrypted',
    type: 'text',
    nullable: true,
    comment: 'AES-256-GCM encrypted provider secret (never returned over API)',
  })
  apiSecretEncrypted!: string | null;
}
