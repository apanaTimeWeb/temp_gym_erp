// RESPONSIBILITY: Provides deterministic input sanitization and PII log masking helpers (Rules 35 & 46).
// FLOW: DTO/Service inputs -> sanitize/normalize before persistence; logs -> maskEmail/maskPhone before emission.

const SCRIPT_BLOCK_PATTERN = /<script\b[^>]*>[\s\S]*?(?:<\/script\s*>|$)/gi;
const STYLE_BLOCK_PATTERN = /<style\b[^>]*>[\s\S]*?(?:<\/style\s*>|$)/gi;
const HTML_TAG_PATTERN = /<[^>]*>/g;

/**
 * Removes ASCII control characters (0x00-0x08, 0x0B, 0x0C, 0x0E-0x1F, 0x7F) without control-regex warnings.
 */
function stripControlChars(input: string): string {
  let output = '';
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    const isBlocked =
      (code >= 0x00 && code <= 0x08) ||
      code === 0x0b ||
      code === 0x0c ||
      (code >= 0x0e && code <= 0x1f) ||
      code === 0x7f;
    if (!isBlocked) {
      output += ch;
    }
  }
  return output;
}

/**
 * Strips executable HTML/script markup, control characters, and outer whitespace from free-text inputs (Rule 46).
 *
 * @param value - Raw user-supplied string.
 * @returns Sanitized plain-text string safe for persistence.
 */
export function sanitizePlainText(value: string): string {
  // Strip script/style blocks to a fixed point BEFORE generic tag stripping
  // so nested payloads like <scr<script></script>ipt>alert(1)</script> lose their body text too.
  let current = value;
  for (let pass = 0; pass < 5; pass += 1) {
    const next = current
      .replace(SCRIPT_BLOCK_PATTERN, '')
      .replace(STYLE_BLOCK_PATTERN, '');
    if (next === current) break;
    current = next;
  }
  const withoutTags = current.replace(HTML_TAG_PATTERN, '');
  return stripControlChars(withoutTags).trim();
}

/**
 * Normalizes an email address to lowercase trimmed form preventing duplicate accounts (Rule 46).
 *
 * @param email - Raw email string.
 * @returns Canonical lowercase trimmed email.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Normalizes a phone number by keeping digits and an optional leading '+' prefix (Rule 46).
 *
 * @param phone - Raw phone number string.
 * @returns Canonical digit string (optionally E.164 '+' prefixed).
 */
export function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

/**
 * Masks an email address for safe structured log emission (Rule 35).
 * Example: "rahul.sharma@gmail.com" -> "r***@gmail.com".
 *
 * @param email - Email address to mask.
 * @returns Partially masked email safe for logs.
 */
export function maskEmail(email: string): string {
  const normalized = normalizeEmail(email);
  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0) {
    return '***';
  }
  return `${normalized[0]}***${normalized.slice(atIndex)}`;
}

/**
 * Masks a phone number keeping only the last 2 digits visible for logs (Rule 35).
 *
 * @param phone - Phone number to mask.
 * @returns Masked phone string.
 */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 2) {
    return '***';
  }
  return `***${digits.slice(-2)}`;
}
