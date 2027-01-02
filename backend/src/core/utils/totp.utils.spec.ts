// RESPONSIBILITY: Unit tests for RFC 6238 TOTP & Base32 utilities (test vector, window bounds, negative counter safety, URI encoding).

import {
  buildOtpAuthUri,
  computeTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from '@/core/utils/totp.utils';

// Official RFC 6238 Appendix B secret ("12345678901234567890" in Base32).
const RFC6238_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

describe('totp.utils', () => {
  it('generates 160-bit (32-char) valid Base32 secret and encoded otpauth URI', () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);

    const uri = buildOtpAuthUri('Smart Gym 360', 'admin@gym.test', secret);
    expect(uri).toContain('otpauth://totp/Smart%20Gym%20360:admin%40gym.test?');
    expect(uri).toContain(`secret=${secret}`);
    expect(uri).toContain('algorithm=SHA1&digits=6&period=30');
  });

  it('matches official RFC 6238 SHA-1 vector at T=59s (counter=1 -> 287082)', () => {
    expect(computeTotpCode(RFC6238_SECRET, 1)).toBe('287082');
    expect(verifyTotpCode(RFC6238_SECRET, '287082', 0, 59_000)).toBe(true);
  });

  it('honors ±1 window, clamps oversized windows to 2, and rejects malformed inputs', () => {
    const baseMs = 1_700_000_000_000;
    const step = Math.floor(baseMs / 1000 / 30);
    const prevCode = computeTotpCode(RFC6238_SECRET, step - 1);
    const farCode = computeTotpCode(RFC6238_SECRET, step - 3);

    expect(verifyTotpCode(RFC6238_SECRET, prevCode, 1, baseMs)).toBe(true);
    expect(verifyTotpCode(RFC6238_SECRET, farCode, 1, baseMs)).toBe(false);
    expect(verifyTotpCode(RFC6238_SECRET, farCode, 10, baseMs)).toBe(false);
    expect(verifyTotpCode(RFC6238_SECRET, '12345', 1, baseMs)).toBe(false);
    expect(verifyTotpCode('NOT*BASE32', '287082', 1, baseMs)).toBe(false);
    expect(verifyTotpCode(null, '287082', 1, baseMs)).toBe(false);
  });

  it('handles counter < 0 and nowMs = 0 safely without throwing RangeError', () => {
    expect(computeTotpCode(RFC6238_SECRET, -1)).toBe('');
    expect(computeTotpCode(RFC6238_SECRET, Number.NaN)).toBe('');
    const step0 = computeTotpCode(RFC6238_SECRET, 0);
    expect(verifyTotpCode(RFC6238_SECRET, step0, 1, 0)).toBe(true);
    expect(verifyTotpCode(RFC6238_SECRET, step0, 1, -1000)).toBe(false);
  });
});
