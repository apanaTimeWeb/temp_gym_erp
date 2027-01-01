// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_integration_api_keys storing SHA-256 hashes only (Rules 39A, 52, 58, 115).
// FLOW: integrations-management -> PlatformIntegrationApiKeyEntity -> MASTER_DB.platform_integration_api_keys.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Scoped developer API key table storing prefix + SHA-256 hash only (never plaintext keys). */
@Entity({ name: 'platform_integration_api_keys' })
export class PlatformIntegrationApiKeyEntity extends BaseMasterEntity {
  @Column({ name: 'integration_id', type: 'uuid', comment: 'FK -> platform_integrations.id' })
  integrationId!: string;

  @Column({ name: 'gym_id', type: 'uuid', nullable: true, comment: 'FK -> platform_gyms.id' })
  gymId!: string | null;

  @Column({ name: 'label', type: 'varchar', length: 100, comment: 'Operator-supplied key label' })
  label!: string;

  @Column({
    name: 'scopes',
    type: 'text',
    array: true,
    default: () => "ARRAY['READ']::text[]",
    comment: 'Granted API scopes (READ, WRITE)',
  })
  scopes!: string[];

  @Column({ name: 'key_prefix', type: 'varchar', length: 16, comment: 'Non-secret display prefix' })
  keyPrefix!: string;

  @Column({ name: 'key_hash', type: 'varchar', length: 64, comment: 'SHA-256 hex digest only' })
  keyHash!: string;

  @Column({ name: 'rate_limit_label', type: 'varchar', length: 40, default: '100/min' })
  rateLimitLabel!: string;

  @Column({ name: 'last_used_at', type: 'timestamptz', nullable: true, comment: 'Last auth UTC' })
  lastUsedAt!: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true, comment: 'Revocation UTC' })
  revokedAt!: Date | null;
}
