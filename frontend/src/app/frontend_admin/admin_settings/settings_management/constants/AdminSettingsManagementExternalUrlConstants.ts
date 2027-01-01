// RESPONSIBILITY: Builds feature-owned contact links for the Admin Settings banner.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior

const ADMIN_SETTINGS_EXTERNAL_URLS = {
  whatsappWeb: 'https://wa.me',
  telephone: 'tel:',
} as const;

/** Accept only ordinary international/national telephone notation, without silently stripping letters or URI delimiters. */
export function normalizeAdminSettingsContactPhone(phone: string): string {
  const trimmed = phone.trim();
  if (!/^[+\d\s().-]+$/.test(trimmed) || (trimmed.includes('+') && !trimmed.startsWith('+'))) return '';
  if ((trimmed.match(/\+/g) ?? []).length > 1) return '';
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15 ? `${trimmed.startsWith('+') ? '+' : ''}${digits}` : '';
}

export function buildAdminSettingsWhatsAppWebUrl(phone: string): string {
  const normalized = normalizeAdminSettingsContactPhone(phone);
  return normalized ? `${ADMIN_SETTINGS_EXTERNAL_URLS.whatsappWeb}/${normalized.replace(/^\+/, '')}` : '';
}

export function buildAdminSettingsPhoneUrl(phone: string): string {
  const normalized = normalizeAdminSettingsContactPhone(phone);
  return normalized ? `${ADMIN_SETTINGS_EXTERNAL_URLS.telephone}${normalized}` : '';
}
