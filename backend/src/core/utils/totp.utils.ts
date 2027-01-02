// RESPONSIBILITY: Zero-dependency RFC 6238 TOTP (HMAC-SHA1, 6-digit, 30s step) & RFC 4648 Base32 utilities using node:crypto.
// FLOW: AuthSessionMfaService / AuthLoginOrchestratorService -> totp.utils (constant-time timingSafeEqual verification).

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

function encodeBase32(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[\s=]+/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) return Buffer.alloc(0);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** Generates a 160-bit CSPRNG Base32 secret compatible with Google Authenticator / Authy / 1Password. */
export function generateTotpSecret(): string {
  return encodeBase32(randomBytes(20));
}

/** Builds a standard `otpauth://totp/...` provisioning URI. */
export function buildOtpAuthUri(issuer: string, accountEmail: string, secretBase32: string): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountEmail)}`;
  return `otpauth://totp/${label}?secret=${encodeURIComponent(secretBase32)}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`;
}

/** Computes a 6-digit RFC 6238 TOTP code for a specific 30-second counter step. */
export function computeTotpCode(secretBase32: string, counter: number): string {
  if (!Number.isSafeInteger(counter) || counter < 0) return '';
  const key = decodeBase32(secretBase32);
  if (key.length === 0) return '';
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac('sha1', key).update(buf).digest();
  const offset = (digest[digest.length - 1] ?? 0) & 0x0f;
  const binary =
    (((digest[offset] ?? 0) & 0x7f) << 24) |
    (((digest[offset + 1] ?? 0) & 0xff) << 16) |
    (((digest[offset + 2] ?? 0) & 0xff) << 8) |
    ((digest[offset + 3] ?? 0) & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0');
}

/** Verifies a 6-digit TOTP code in constant time within `±window` 30s steps (default ±1). */
export function verifyTotpCode(
  secretBase32: string | null | undefined,
  candidateCode: string | null | undefined,
  window: number = 1,
  nowMs: number = Date.now(),
): boolean {
  if (!secretBase32 || !candidateCode || !/^\d{6}$/.test(candidateCode)) return false;
  if (!Number.isFinite(nowMs) || nowMs < 0) return false;
  const safeWindow = Number.isInteger(window) ? Math.max(0, Math.min(2, window)) : 1;
  const step = Math.floor(nowMs / 1000 / TOTP_STEP_SECONDS);
  const candidateBuf = Buffer.from(candidateCode, 'utf8');
  let matched = false;
  for (let delta = -safeWindow; delta <= safeWindow; delta += 1) {
    const targetCounter = step + delta;
    if (targetCounter < 0) continue;
    const expected = computeTotpCode(secretBase32, targetCounter);
    if (expected.length !== TOTP_DIGITS) continue;
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (timingSafeEqual(expectedBuf, candidateBuf)) {
      matched = true;
    }
  }
  return matched;
}
