// RESPONSIBILITY: Unit tests verifying XSS stripping, normalization, and PII masking helpers (Rules 35, 46, 101).
// FLOW: Untrusted strings -> sanitization utils -> safe normalized values & masked log strings.

import {
  maskEmail,
  maskPhone,
  normalizeEmail,
  normalizePhone,
  sanitizePlainText,
} from '@/core/utils/sanitization.utils';

describe('sanitization.utils', () => {
  it('strips HTML tags, script/style blocks, control chars, and surrounding spaces', () => {
    expect(sanitizePlainText('  <script>alert(1)</script>Rahul\u0007  ')).toBe('Rahul');
    expect(sanitizePlainText('<script>alert(1)</script >Safe')).toBe('Safe');
    expect(sanitizePlainText('<script>alert(1)')).toBe('');
    expect(sanitizePlainText('<style>body{color:red}</style>OK')).toBe('OK');
    expect(sanitizePlainText('<scr<script></script>ipt>alert(1)</script>Clean')).toBe('Clean');
  });

  it('normalizes email addresses and phone numbers canonically', () => {
    expect(normalizeEmail('  User@GymERP.COM ')).toBe('user@gymerp.com');
    expect(normalizePhone(' +91 (987) 654-3210 ')).toBe('+919876543210');
  });

  it('masks email and phone PII for structured logs', () => {
    expect(maskEmail('rahul.sharma@gmail.com')).toBe('r***@gmail.com');
    expect(maskPhone('+919876543210')).toBe('***10');
  });
});
