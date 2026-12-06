'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/frontend_manager/manager_communications/communications_compose', labelKey: 'COMPOSE', testId: 'manager_manager_communications-layout-link-communications_compose' },
  { href: '/frontend_manager/manager_communications/communications_history', labelKey: 'HISTORY', testId: 'manager_manager_communications-layout-link-communications_history' },
  { href: '/frontend_manager/manager_communications/communications_automations', labelKey: 'AUTOMATIONS', testId: 'manager_manager_communications-layout-link-communications_automations' },
  { href: '/frontend_manager/manager_communications/communications_churn_recovery', labelKey: 'CHURN_RECOVERY', testId: 'manager_manager_communications-layout-link-communications_churn_recovery' },
  { href: '/frontend_manager/manager_communications/notifications_inbox', labelKey: 'NOTIFICATIONS', testId: 'manager_manager_communications-layout-link-notifications_inbox' },
] as const;

export default function ManagerCommunicationsDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_NAVIGATION');
  const pathname = usePathname();

  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      <nav aria-label={t('SUBMODULE_NAVIGATION_LABEL')} className="border-b border-border/80 bg-header/95 dark:bg-[#0B0F19]/85 backdrop-blur-md px-3 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto manager-shell-scrollbar">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold motion-safe:transition-all ${isActive ? 'border-orange-500/45 bg-orange-500/15 text-orange-600 dark:text-orange-300 shadow-[0_2px_10px_rgba(255,90,31,0.16)]' : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
                data-testid={item.testId}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </div>
      </nav>
      {children}
    </section>
  );
}
