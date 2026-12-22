// RESPONSIBILITY: Date presets and payment-status presentation for Store Sales only.
export const DATE_FILTERS = ['this_month', 'last_month', 'last_3_months', 'last_6_months', 'this_year', 'monthly', 'yearly', 'custom'] as const;
export const ADMIN_SALES_ORDER_STATUS = { PAID: 'paid' } as const;
export const ADMIN_SALES_STORE_SALES_ITEMS_PER_PAGE = 10 as const;
export const ADMIN_SALES_PAYMENT_MODE_STYLES: Record<string, string> = {
  Cash: 'bg-pay-cash-bg text-pay-cash',
  UPI: 'bg-pay-upi-bg text-pay-upi',
  Card: 'bg-pay-card-bg text-pay-card',
  Bank: 'bg-pay-bank-bg text-pay-bank',
};
const STORE_SALES_WHATSAPP_BASE_URL = 'https://wa.me/' as const;

export function buildAdminSalesStoreOrderWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  return digits.length >= 10 && digits.length <= 15 ? `${STORE_SALES_WHATSAPP_BASE_URL}${digits}` : '';
}
