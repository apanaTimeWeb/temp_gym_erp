// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_integrations with encrypted secret column (Rules 39A, 53, 58).
// FLOW: integrations-management -> PlatformIntegrationEntity -> MASTER_DB.platform_integrations.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Third-party platform integration registry (API secrets encrypted via AES-256-GCM — Rule 53). */
@Entity({ name: 'platform_integrations' })
export class PlatformIntegrationEntity extends BaseMasterEntity {
  @Column({ name: 'provider_key', type: 'varchar', length: 64 })
  providerKey!: string;

  @Column({ name: 'display_name', type: 'varchar', length: 120 })
  displayName!: string;

  @Column({ name: 'is_enabled', type: 'boolean', default: false })
  isEnabled!: boolean;

  @Column({ name: 'config_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  configJson!: Record<string, unknown>;

  @Column({ name: 'api_secret_encrypted', type: 'text', nullable: true })
  apiSecretEncrypted!: string | null;
}
