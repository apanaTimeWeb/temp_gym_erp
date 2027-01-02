// RESPONSIBILITY: Renders coupon code entry/badge and localized GST rate selector for POS modal (Rule 15 ceiling).
'use client';

import { Check, Loader2, Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerStorePointOfSaleCouponSectionProps {
  readonly couponCode: string;
  readonly appliedCoupon: string | null;
  readonly couponLoading: boolean;
  readonly couponError: string;
  readonly orderTotal: number;
  readonly taxRateBps: number;
  readonly onCouponCodeChange: (value: string) => void;
  readonly onApplyCoupon: () => void;
  readonly onRemoveCoupon: () => void;
  readonly onTaxRateChange: (bps: number) => void;
}

const GST_RATE_OPTIONS = [0, 500, 1200, 1800, 2800] as const;

export default function ManagerStorePointOfSaleCouponSection({
  couponCode,
  appliedCoupon,
  couponLoading,
  couponError,
  orderTotal,
  taxRateBps,
  onCouponCodeChange,
  onApplyCoupon,
  onRemoveCoupon,
  onTaxRateChange,
}: ManagerStorePointOfSaleCouponSectionProps) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');

  return (
    <div className="mt-4 pt-3 border-t border-border space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary uppercase">
        <Tag size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
        <span>{t('TEXT_COUPON_SECTION_TITLE')}</span>
      </div>
      {!appliedCoupon ? (
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={32}
            value={couponCode}
            onChange={(e) => onCouponCodeChange(e.target.value.toUpperCase())}
            placeholder={t('TEXT_COUPON_PLACEHOLDER')}
            aria-label={t('TEXT_COUPON_SECTION_TITLE')}
            aria-invalid={Boolean(couponError)}
            aria-describedby={couponError ? 'manager-pos-coupon-error' : undefined}
            className="min-h-11 flex-1 px-3 py-2 text-xs bg-input border border-border-input rounded-lg text-text-primary uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          <button
            type="button"
            onClick={onApplyCoupon}
            disabled={!couponCode.trim() || couponLoading || orderTotal <= 0}
            aria-busy={couponLoading}
            data-testid="manager_store-pos-apply-coupon"
            className="min-h-11 px-4 py-2 text-xs font-semibold bg-primary text-on-primary rounded-lg hover:bg-primary-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {couponLoading ? (
              <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
            ) : (
              t('TEXT_COUPON_APPLY')
            )}
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between p-2 bg-success-bg border border-success rounded-lg text-xs">
          <div className="flex items-center gap-1.5 text-success-text font-semibold">
            <Check size={18} strokeWidth={2} aria-hidden="true" />
            <span>{appliedCoupon}</span>
          </div>
          <button
            type="button"
            onClick={onRemoveCoupon}
            className="min-h-11 px-2 text-text-secondary hover:text-danger-text text-xs underline rounded-md cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('TEXT_COUPON_REMOVE')}
          </button>
        </div>
      )}
      {couponError && (
        <p id="manager-pos-coupon-error" className="text-xs text-danger-text" role="alert" data-testid="manager_store-pos-coupon-error">
          {couponError}
        </p>
      )}
      <div className="pt-2">
        <label htmlFor="manager-pos-gst-rate" className="block text-xs font-semibold text-text-secondary uppercase mb-1">
          {t('TEXT_GST_LABEL')}
        </label>
        <select
          id="manager-pos-gst-rate"
          data-testid="manager_store-pos-gst-select"
          value={taxRateBps}
          onChange={(e) => onTaxRateChange(Number(e.target.value))}
          className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {GST_RATE_OPTIONS.map((bps) => (
            <option key={bps} value={bps}>
              {bps === 0 ? t('TEXT_GST_NONE') : t('TEXT_GST_OPTION', { rate: bps / 100 })}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
