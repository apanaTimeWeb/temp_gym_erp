// RESPONSIBILITY: Pure receipt-URL safety and status-badge token helpers for finance_expenses table.
// DATA FLOW: raw receiptUrl/status -> helper -> safe boolean or semantic Tailwind class pair.

/** Allows only http/https receipt URLs (blocks javascript: and data: protocols). */
export function isSafeExpenseReceiptUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, typeof window !== 'undefined' ? window.location.origin : 'https://invalid.local');
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Resolves semantic status badge token classes matching expense lifecycle states. */
export function getExpenseStatusBadgeClass(status: string): string {
  const normalized = status.toUpperCase();
  if (normalized === 'APPROVED' || normalized === 'PAID') return 'bg-success-bg text-success-text';
  if (normalized === 'REJECTED') return 'bg-danger-bg text-danger-text';
  if (normalized === 'DRAFT') return 'bg-input text-secondary';
  return 'bg-warning-bg text-warning-text';
}
