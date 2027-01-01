// RESPONSIBILITY: Renders ManagerStoreProductsCatalogKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import { AlertTriangle, Package, ShoppingCart, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useDateRangeSuffix } from '@/lib/useDateRangeSuffix';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/ManagerStoreProductsCatalogLocalEnvConfig';
import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsLogic';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsFormatters';

/** @description Renders the ManagerStoreProductsCatalogKPIs summary strip and low-stock alert for the Store Product Catalogue leaf. */
export default function ManagerStoreProductsCatalogKPIs() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();
  const { summary } = useManagerStoreProductsLogic();
  const dateSuffix = useDateRangeSuffix();

  const kpis = [
    {
      label: t('TEXT_KPI_TOTAL_PRODUCTS') + dateSuffix,
      value: summary ? summary.totalProducts : '—',
      icon: Package,
      color: 'text-info-text',
      bg: 'bg-info-bg',
    },
    {
      label: t('TEXT_KPI_TOTAL_ORDERS') + dateSuffix,
      value: summary ? summary.totalOrders : '—',
      icon: ShoppingCart,
      color: 'text-success-text',
      bg: 'bg-success-bg',
    },
    {
      label: t('TEXT_KPI_STORE_REVENUE') + dateSuffix,
      value: summary ? ManagerStoreProductsFormatCurrency(summary.totalRevenue, ManagerEnvConfig.currencyCode, locale) : '—',
      icon: TrendingUp,
      color: 'text-warning-text',
      bg: 'bg-warning-bg',
    },
    {
      label: t('TEXT_KPI_LOW_STOCK') + dateSuffix,
      value: summary ? summary.lowStockProducts.length : '—',
      icon: AlertTriangle,
      color: 'text-danger-text',
      bg: 'bg-danger-bg',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-border bg-card p-5 shadow-card flex items-start justify-between gap-3 motion-safe:transition-colors motion-safe:duration-base hover:border-primary"
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider truncate">{s.label}</p>
              <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5 truncate">{s.value}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl border border-border ${s.bg} flex items-center justify-center shrink-0`}>
              <s.icon size={18} strokeWidth={2} className={s.color} aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>

      {(summary?.lowStockProducts?.length ?? 0) > 0 && (
        <div
          data-testid="manager_store-manager-store-kpis-status"
          role="status"
          aria-live="polite"
          className="bg-danger-bg border border-danger rounded-xl p-4 flex items-center gap-3"
        >
          <AlertTriangle size={18} strokeWidth={2} className="text-danger-text shrink-0" aria-hidden="true" />
          <p className="text-sm text-danger-text font-medium">
            {t('COPY_LOW_STOCK_ALERT')} {summary?.lowStockProducts.map((p) => p.name).join(', ')}
          </p>
        </div>
      )}
    </div>
  );
}

export const ManagerStoreProductsKPIs = ManagerStoreProductsCatalogKPIs;
