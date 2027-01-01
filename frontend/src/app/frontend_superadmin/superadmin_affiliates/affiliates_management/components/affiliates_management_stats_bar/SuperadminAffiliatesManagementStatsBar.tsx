// RESPONSIBILITY: Renders KPI summary cards for total affiliates and page commission totals using semantic tokens.
'use client';

import { Coins, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { SuperadminAffiliatesFormatCurrency } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementFormatCurrency';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementFormatters';

import type { SuperadminAffiliatesStatsBarProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_stats_bar.types';

/**
 * @description Displays high-contrast KPI cards with locale-aware numbering and multi-currency formatting.
 * @dependencies Uses SuperadminAffiliatesFormatCurrency, formatNumber, and semantic design tokens.
 * @edge-case Marks negative commission totals using danger-text semantic token.
 */
export default function SuperadminAffiliatesManagementStatsBar({
  totalAffiliates,
  totalCommission,
  currency = 'INR',
}: SuperadminAffiliatesStatsBarProps) {
  const t = useTranslations('superadmin_affiliates');
  const locale = useLocale();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between gap-3 shadow-card motion-safe:transition-colors motion-safe:duration-base">
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">
            {t('ui.total_affiliates_d21460f')}
          </span>
          <div className="text-kpi font-bold text-text-primary tabular-nums mt-1.5">
            {formatNumber(totalAffiliates)}
          </div>
        </div>
        <div className="w-11 h-11 rounded-xl bg-info-bg border border-border flex items-center justify-center shrink-0">
          <Users size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between gap-3 shadow-card motion-safe:transition-colors motion-safe:duration-base">
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">
            {t('ui.current_page_commission_earned')}
          </span>
          <div
            className={`text-kpi font-bold tabular-nums mt-1.5 ${
              totalCommission < 0 ? 'text-danger-text' : 'text-text-primary'
            }`}
          >
            {SuperadminAffiliatesFormatCurrency(totalCommission, currency, locale)}
          </div>
        </div>
        <div className="w-11 h-11 rounded-xl bg-success-bg border border-border flex items-center justify-center shrink-0">
          <Coins size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
