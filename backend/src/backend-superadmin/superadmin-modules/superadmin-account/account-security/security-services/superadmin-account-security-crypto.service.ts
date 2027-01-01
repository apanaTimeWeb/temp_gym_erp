// RESPONSIBILITY: Local node:crypto scrypt password hashing, constant-time verification, and SHA-256 digests (Rules 35, 52, 77).
// FLOW: AccountSecurityOrchestrator -> verifyPassword / hashPassword / sha256Digest (zero cross-role imports).

import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { Injectable } from '@nestjs/common';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

/** Constant scrypt hash used solely to equalize timing when account lookup returns null (anti-enumeration). */
export const DUMMY_SECURITY_SCRYPT_HASH = `scrypt$${Buffer.alloc(16, 1).toString('base64')}$${Buffer.alloc(64, 2).toString('base64')}`;

/** Local crypto helper matching auth-login `scrypt$salt$hash` storage format without cross-role imports (WET Rule 0A.2). */
@Injectable()
export class SuperadminAccountSecurityCryptoService {
  /** Hashes a new password with a fresh 16-byte random salt using memory-hard scrypt. */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('base64');
    const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
    return `scrypt$${salt}$${derived.toString('base64')}`;
  }

  /** Constant-time password verification against stored `scrypt$salt$hash` string. */
  async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt' || !parts[1] || !parts[2]) {
      return false;
    }
    const expected = Buffer.from(parts[2], 'base64');
    const actual = (await scrypt(password, parts[1], expected.length)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  /** Computes SHA-256 hex digest for non-reversible idempotency fingerprints (never store raw passwords). */
  sha256Digest(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }
}
