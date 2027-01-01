// RESPONSIBILITY: Provides scrypt password verification & SHA-256 refresh-token hashing using node:crypto (Rules 35 & 52).
// FLOW: LoginService verifies scrypt hash timing-safely; stores only SHA-256 refresh token digest in PostgreSQL.

import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { Injectable } from '@nestjs/common';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

/** Pure Node crypto helper avoiding native addon issues (zero extra npm deps — Rule 77). */
@Injectable()
export class AuthLoginCryptoService {
  /** Hashes a password with a fresh 16-byte salt using memory-hard scrypt. */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('base64');
    const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
    return `scrypt$${salt}$${derived.toString('base64')}`;
  }

  /** Constant-time password verification against stored `scrypt$salt$hash` format. */
  async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt' || !parts[1] || !parts[2]) {
      return false;
    }
    const expected = Buffer.from(parts[2], 'base64');
    const actual = (await scrypt(password, parts[1], expected.length)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  /** Computes SHA-256 digest of a refresh token before DB storage (Rule 52 — never store raw tokens). */
  hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken, 'utf8').digest('hex');
  }
}
