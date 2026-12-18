// RESPONSIBILITY: Renders ManagerDashboardOverviewPromoCard's informational card for the owning branch dashboard.
'use client';
import { useTranslations } from 'next-intl';

import { GYM_DETAILS } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGymIdentity';

/** @description Renders a branch identity summary card using semantic primary contrast tokens. @dependencies GYM_DETAILS identity constant and dashboard translations. @edge-case Maintains high text contrast across light and dark themes. */
export default function ManagerDashboardOverviewPromoCard() {
  const t = useTranslations('MANAGER_DASHBOARD');

  return (
    <div className="relative overflow-hidden rounded-2xl p-4 sm:p-5 text-on-primary bg-primary border border-border shadow-card">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-info via-primary-subtle to-transparent" />
      <h3 className="font-bold text-base mb-1">{GYM_DETAILS.name}</h3>
      <p className="text-sm mb-3 opacity-90">{t('COPY_COMPLETE_GYM_MANAGEMENT_SYSTEM')}</p>
      <div className="text-sm font-bold tabular-nums">{GYM_DETAILS.phone}</div>
    </div>
  );
}
