/** Shared pure/action helpers for Coupons desktop rows and mobile cards. */
import {
  SUPERADMIN_BILLING_COUPONS_MANAGEMENT_EXTERNAL,
  SUPERADMIN_COUPON_DEFAULT_CURRENCY,
  SUPERADMIN_COUPON_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { formatSuperadminBillingCouponsDisplayDate } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementDateUtils';
import { SuperadminBillingCouponsFormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementFormatCurrency';
import { SuperadminBillingCouponsWhatsAppReceiptFormatter } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementWhatsappReceiptFormatter';

import type { Coupon, CouponStatus } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management.types';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;

/** Formats a coupon's discount display string in localized minor-unit currency or percentage. */
export function formatSuperadminCouponDiscount(coupon: Coupon, locale: string, t: TranslateFn): string {
  if (coupon.discountType === 'PERCENTAGE') {
    return `${coupon.discountValue}${t('ui.off_22958f9a')}`;
  }
  const currency = coupon.currency || SUPERADMIN_COUPON_DEFAULT_CURRENCY;
  return `${SuperadminBillingCouponsFormatCurrency(coupon.discountValue, currency, locale)} ${t('ui.off_88559a0c')}`;
}

/** Returns token-aligned toggle button styling without inline JSX IIFEs. */
export function getSuperadminCouponToggleClass(status: CouponStatus): string {
  if (status === SUPERADMIN_COUPON_STATUS_CODES.EXPIRED || status === SUPERADMIN_COUPON_STATUS_CODES.DEPLETED) {
    return 'opacity-30 cursor-not-allowed bg-input';
  }
  if (status === SUPERADMIN_COUPON_STATUS_CODES.ACTIVE) {
    return 'text-success-text hover:text-success-text bg-input hover:bg-success-bg';
  }
  return 'text-text-secondary hover:text-primary-text bg-input hover:bg-surface-hover';
}

/** Builds and opens a sanitized WhatsApp share intent for the coupon. */
export function shareSuperadminCouponWhatsApp(coupon: Coupon, locale: string, t: TranslateFn): void {
  const dateStr = formatSuperadminBillingCouponsDisplayDate(coupon.expiryDate, locale);
  const discountStr = formatSuperadminCouponDiscount(coupon, locale, t);
  const waText = SuperadminBillingCouponsWhatsAppReceiptFormatter({
    dateLabel: t('ui.whatsapp_date_label'),
    customerInfoTitle: t('ui.whatsapp_customer_info'),
    title: t('ui.whatsapp_coupon_title'),
    subtitle: t('ui.whatsapp_coupon_subtitle'),
    sections: [
      {
        items: {
          [t('ui.whatsapp_coupon_code')]: coupon.code,
          [t('ui.whatsapp_discount')]: discountStr,
        },
      },
      {
        title: t('ui.whatsapp_coupon_details'),
        items: {
          [t('ui.whatsapp_valid_until')]: dateStr,
          [t('ui.whatsapp_remaining')]: t('ui.whatsapp_remaining_count', { count: Math.max(0, coupon.maxUses - coupon.currentUses) }),
        },
      },
    ],
    footer: t('ui.whatsapp_apply_footer'),
  });
  window.open(SUPERADMIN_BILLING_COUPONS_MANAGEMENT_EXTERNAL.WHATSAPP_SHARE(waText), '_blank', 'noopener,noreferrer');
}

/** Dispatches the feature-scoped custom event to open the redemption drawer. */
export function dispatchOpenCouponHistoryEvent(coupon: Coupon): void {
  document.dispatchEvent(new CustomEvent('open-coupon-history', { detail: coupon }));
}
