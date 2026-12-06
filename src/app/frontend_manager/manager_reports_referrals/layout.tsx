'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';

export default function ManagerReportsReferralsDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_REPORTS_REFERRALS_NAVIGATION');
  const pathname = usePathname();
  const isReportsActive = pathname === '/frontend_manager/manager_reports_referrals/reports_overview' || pathname.startsWith('/frontend_manager/manager_reports_referrals/reports_overview/');
  const isReferralsActive = pathname === '/frontend_manager/manager_reports_referrals/referrals_rewards' || pathname.startsWith('/frontend_manager/manager_reports_referrals/referrals_rewards/');

  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      <nav aria-label={t('SUBMODULE_NAVIGATION_LABEL')} className="border-b border-border/80 bg-header/95 dark:bg-[#0B0F19]/85 backdrop-blur-md px-3 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto manager-shell-scrollbar">
          <Link
            href="/frontend_manager/manager_reports_referrals/reports_overview"
            aria-current={isReportsActive ? 'page' : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold motion-safe:transition-all ${isReportsActive ? 'border-orange-500/45 bg-orange-500/15 text-orange-600 dark:text-orange-300 shadow-[0_2px_10px_rgba(255,90,31,0.16)]' : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
            data-testid="manager_manager_reports_referrals-layout-link-reports_overview"
          >
            {t('REPORTS_OVERVIEW')}
          </Link>
          <Link
            href="/frontend_manager/manager_reports_referrals/referrals_rewards"
            aria-current={isReferralsActive ? 'page' : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold motion-safe:transition-all ${isReferralsActive ? 'border-orange-500/45 bg-orange-500/15 text-orange-600 dark:text-orange-300 shadow-[0_2px_10px_rgba(255,90,31,0.16)]' : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
            data-testid="manager_manager_reports_referrals-layout-link-referrals_rewards"
          >
            {t('REFERRALS_AND_REWARDS')}
          </Link>
        </div>
      </nav>
      {children}
    </section>
  );
}
