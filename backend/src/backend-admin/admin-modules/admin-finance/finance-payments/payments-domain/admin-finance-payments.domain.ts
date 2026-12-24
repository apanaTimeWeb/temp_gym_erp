// RESPONSIBILITY: Pure PII masking and tax-BPS helpers for finance-payments (zero ORM deps, Rules 35 & 109).
// FLOW: Mapper -> pure deterministic formatters.

/** Masks member phone keeping only last 4 digits visible (Rule 35). */
export function maskPaymentPhone(raw: string | null | undefined): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  return digits.length >= 4 ? `••••••${digits.slice(-4)}` : '••••';
}

/** Masks member email keeping first character + domain visible (Rule 35). */
export function maskPaymentEmail(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const at = trimmed.lastIndexOf('@');
  if (at < 1 || at === trimmed.length - 1) return '••••';
  return `${trimmed[0]}***@${trimmed.slice(at + 1)}`;
}

/** Converts integer basis points (e.g. 1800) to decimal percentage (18) cleanly. */
export function bpsToPercent(bps: number | null | undefined): number {
  const n = Number(bps ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) / 100 : 0;
}
