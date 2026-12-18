// RESPONSIBILITY: Sanitizes phone numbers and builds safe https://wa.me URLs for member notifications.
/** Returns a sanitized https://wa.me link when the phone has >= 7 digits, otherwise null. */
export function buildSessionWhatsAppUrl(phone: string | undefined, message: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
