// RESPONSIBILITY: Renders ManagerStoreProductsCatalogKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Package, ShoppingCart, TrendingUp, AlertTriangle } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { useDateRangeSuffix } from '@/lib/useDateRangeSuffix';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/ManagerStoreProductsCatalogLocalEnvConfig';

import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsLogic';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsFormatters';


/** @description Renders the ManagerStoreProductsCatalogKPIs component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (4 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerStoreProductsCatalogKPIs() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();

 const { summary } = useManagerStoreProductsLogic();
 const dateSuffix = useDateRangeSuffix();

 const kpis = [
  {
    label: t("TEXT_KPI_TOTAL_PRODUCTS") + dateSuffix,
    value: summary ? summary.totalProducts : '—',
    icon: Package,
    color: 'text-info-text',
    bg: 'bg-info-bg',
    border: 'border-sky-500/40 hover:border-sky-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#131D2E] dark:to-[#0C1220]',
    topBar: 'from-[#38BDF8] via-[#22D3EE] to-transparent',
    glow: 'bg-sky-400',
    stroke: '#38BDF8',
  },
  {
    label: t("TEXT_KPI_TOTAL_ORDERS") + dateSuffix,
    value: summary ? summary.totalOrders : '—',
    icon: ShoppingCart,
    color: 'text-success-text',
    bg: 'bg-success-bg',
    border: 'border-emerald-500/40 hover:border-emerald-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#121E2D] dark:to-[#0C1220]',
    topBar: 'from-[#10B981] via-[#34D399] to-transparent',
    glow: 'bg-emerald-400',
    stroke: '#34D399',
  },
  {
    label: t("TEXT_KPI_STORE_REVENUE") + dateSuffix,
    value: summary ? ManagerStoreProductsFormatCurrency(summary.totalRevenue, ManagerEnvConfig.currencyCode, locale) : '—',
    icon: TrendingUp,
    color: 'text-warning-text',
    bg: 'bg-warning-bg',
    border: 'border-amber-500/40 hover:border-amber-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#151B2C] dark:to-[#0C1220]',
    topBar: 'from-[#F59E0B] via-[#FACC15] to-transparent',
    glow: 'bg-amber-400',
    stroke: '#FBBF24',
  },
  {
    label: t("TEXT_KPI_LOW_STOCK") + dateSuffix,
    value: summary ? summary.lowStockProducts.length : '—',
    icon: AlertTriangle,
    color: 'text-danger-text',
    bg: 'bg-danger-bg',
    border: 'border-rose-500/40 hover:border-rose-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#2B121B] dark:via-[#141B2D] dark:to-[#0C1220]',
    topBar: 'from-[#F43F5E] via-[#FB7185] to-transparent',
    glow: 'bg-rose-400',
    stroke: '#FB7185',
  },
 ];

 return (
 <div className="space-y-5">
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
 {kpis.map((s) => (
 <div key={s.label} className={`relative overflow-hidden rounded-2xl p-5 shadow-card border flex items-start justify-between gap-3 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${s.surface} ${s.border}`}>
 <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${s.topBar}`} />
 <span aria-hidden="true" className={`pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${s.glow}`} />
 <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-12 w-28 opacity-20">
   <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={s.stroke} strokeWidth="2.5" strokeLinecap="round" />
 </svg>
 <div className="relative min-w-0 flex-1">
 <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider truncate">{s.label}</p>
 <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5 truncate">{s.value}</p>
 </div>
 <div className={`relative w-10 h-10 rounded-xl border border-white/10 ${s.bg} flex items-center justify-center shrink-0 shadow-sm`}>
 <s.icon size={18} className={s.color} />
 </div>
 </div>
 ))}
 </div>

 {(summary?.lowStockProducts?.length ?? 0) > 0 && (
 <div data-testid="manager_store-manager-store-kpis-status" className="bg-danger-bg border border-border rounded-xl p-4 flex items-center gap-3">
 <AlertTriangle size={18} strokeWidth={2} className="text-danger-text flex-shrink-0"/>
 <p className="text-sm text-danger-text font-medium">{t("COPY_LOW_STOCK_ALERT")}{summary!.lowStockProducts.map(p => p.name).join(', ')}
 </p>
 </div>
 )}
 </div>
 );
}

export const ManagerStoreProductsKPIs = ManagerStoreProductsCatalogKPIs;

