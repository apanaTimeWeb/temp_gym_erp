// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.users (Rules 35, 39A, 53, 58, 60, 66).
// FLOW: auth-login repositories -> AuthUserEntity -> MASTER_DB.users.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/**
 * Global identity table stored in MASTER_DB (MASTER_GLOBAL).
 * Authoritative owner: backend-auth/auth-login/login-credentials-and-demo-access (Rule 39A).
 */
@Entity({ name: 'users' })
export class AuthUserEntity extends BaseMasterEntity {
  @Column({
    name: 'email',
    type: 'varchar',
    length: 254,
    comment: 'Normalized lowercase login email (Rule 46).',
  })
  email!: string;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    comment: 'scrypt salted hash — never plaintext (Rule 35).',
  })
  passwordHash!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120, comment: 'Sanitized display name.' })
  fullName!: string;

  @Column({
    name: 'phone',
    type: 'varchar',
    length: 20,
    nullable: true,
    comment: 'Optional normalized phone number.',
  })
  phone!: string | null;

  @Column({
    name: 'mfa_enabled',
    type: 'boolean',
    default: false,
    comment: 'Whether TOTP MFA is enabled.',
  })
  mfaEnabled!: boolean;

  @Column({
    name: 'mfa_secret_encrypted',
    type: 'text',
    nullable: true,
    comment: 'AES-256-GCM encrypted TOTP secret (Rule 53).',
  })
  mfaSecretEncrypted!: string | null;

  @Column({
    name: 'is_active',
    type: 'boolean',
    default: true,
    comment: 'Account login eligibility flag.',
  })
  isActive!: boolean;
}
