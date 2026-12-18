// RESPONSIBILITY: Builds feature-owned WhatsApp web destinations for Sales follow-up actions.
// DATA FLOW: feature recipient phone/message → validated India WhatsApp number → external URL.
const ADMIN_SALES_WHATSAPP_WEB_URL = 'https://wa.me/91' as const;

/** The configured wa.me base already contains country prefix 91. Reject unknown country numbers. */
export function normalizeAdminSalesPendingPaymentsWhatsAppNumber(phone: string): string {
  if (typeof phone !== 'string' || !/^\+?[0-9\s().-]+$/.test(phone.trim())) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return '';
}

export function buildAdminSalesWhatsAppWebUrl(phone: string, message: string): string {
  const localNumber = normalizeAdminSalesPendingPaymentsWhatsAppNumber(phone);
  return localNumber ? `${ADMIN_SALES_WHATSAPP_WEB_URL}${localNumber}?text=${encodeURIComponent(message)}` : '';
}
