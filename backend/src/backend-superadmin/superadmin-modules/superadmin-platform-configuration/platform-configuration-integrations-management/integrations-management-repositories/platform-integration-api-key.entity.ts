// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_integration_api_keys storing SHA-256 hashes only (Rules 39A, 52, 58).
// FLOW: integrations-management -> PlatformIntegrationApiKeyEntity -> MASTER_DB.platform_integration_api_keys.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Scoped integration API key table storing prefix + SHA-256 hash only (never plaintext keys). */
@Entity({ name: 'platform_integration_api_keys' })
export class PlatformIntegrationApiKeyEntity extends BaseMasterEntity {
  @Column({ name: 'integration_id', type: 'uuid' })
  integrationId!: string;

  @Column({ name: 'label', type: 'varchar', length: 100 })
  label!: string;

  @Column({ name: 'key_prefix', type: 'varchar', length: 16 })
  keyPrefix!: string;

  @Column({ name: 'key_hash', type: 'varchar', length: 64 })
  keyHash!: string;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt!: Date | null;
}
