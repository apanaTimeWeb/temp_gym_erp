// RESPONSIBILITY: Local WET crypto utility for scrypt password hashing, SHA-256 digests, and timing-safe comparison (Rules 0A.2, 35, 52).
// FLOW: AuthPasswordResetOrchestratorService -> AuthPasswordResetCryptoService (zero sibling dependency on auth-login).

import { createHash, randomBytes, randomInt, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { Injectable } from '@nestjs/common';

import { AUTH_PASSWORD_RESET_POLICY } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-constants/auth-password-reset-otp-recovery.constants';

const scrypt = promisify(scryptCallback);

/** Module-local crypto service preserving exact `scrypt$salt$hash` compatibility with login verification. */
@Injectable()
export class AuthPasswordResetCryptoService {
  /** Hashes a password with a fresh 16-byte salt using memory-hard scrypt. */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(AUTH_PASSWORD_RESET_POLICY.SCRYPT_SALT_BYTES).toString('base64');
    const derived = (await scrypt(
      password,
      salt,
      AUTH_PASSWORD_RESET_POLICY.SCRYPT_KEY_LENGTH,
    )) as Buffer;
    return `scrypt$${salt}$${derived.toString('base64')}`;
  }

  /** Computes a deterministic SHA-256 hex digest for OTPs, reset tokens, and normalized emails. */
  sha256Hex(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  /** Generates a cryptographically secure 6-digit numeric OTP code. */
  generateOtpCode(): string {
    return String(
      randomInt(AUTH_PASSWORD_RESET_POLICY.OTP_MIN, AUTH_PASSWORD_RESET_POLICY.OTP_MAX_EXCLUSIVE),
    );
  }

  /** Generates a cryptographically secure hex reset grant token. */
  generateResetToken(): string {
    return randomBytes(AUTH_PASSWORD_RESET_POLICY.RESET_TOKEN_BYTES).toString('hex');
  }

  /** Constant-time equality comparison for SHA-256 hex digests. */
  safeEqualHex(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  }
}
