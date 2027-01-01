// RESPONSIBILITY: Local node:crypto scrypt password hashing, constant-time verification, and SHA-256 digests (Rules 35, 52, 77).
// FLOW: Orchestrator -> verifyPassword / hashPassword / sha256Digest (strict WET, zero cross-role imports).

import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { Injectable } from '@nestjs/common';

import { TRAINER_SECURITY_CRYPTO } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-constants/trainer-account-security.constants';

const scrypt = promisify(scryptCallback);

/** Constant dummy scrypt hash equalizing verification timing when account lookup returns null (anti-enumeration). */
export const DUMMY_TRAINER_SCRYPT_HASH = `scrypt$${Buffer.alloc(
  TRAINER_SECURITY_CRYPTO.SALT_BYTES,
  5,
).toString('base64')}$${Buffer.alloc(TRAINER_SECURITY_CRYPTO.KEY_LENGTH, 6).toString('base64')}`;

/** Local password crypto helper matching MASTER_DB `scrypt$salt$hash` format (Rule 0A.2 strict WET). */
@Injectable()
export class TrainerAccountSecurityCryptoService {
  /** Hashes a password with a fresh 16-byte random salt via memory-hard scrypt. */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(TRAINER_SECURITY_CRYPTO.SALT_BYTES).toString('base64');
    const derived = (await scrypt(
      password,
      salt,
      TRAINER_SECURITY_CRYPTO.KEY_LENGTH,
    )) as Buffer;
    return `${TRAINER_SECURITY_CRYPTO.ALGORITHM}$${salt}$${derived.toString('base64')}`;
  }

  /** Verifies a candidate password against stored `scrypt$salt$hash` in constant time. */
  async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const parts = storedHash.split('$');
    if (
      parts.length !== 3 ||
      parts[0] !== TRAINER_SECURITY_CRYPTO.ALGORITHM ||
      !parts[1] ||
      !parts[2]
    ) {
      return false;
    }
    const expected = Buffer.from(parts[2], 'base64');
    const actual = (await scrypt(password, parts[1], expected.length)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  /** Computes non-reversible SHA-256 hex digest for idempotency fingerprints (never store raw passwords). */
  sha256Digest(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }
}
