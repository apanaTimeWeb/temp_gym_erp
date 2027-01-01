"use client";
// Domain shell: secondary navigation only. Business logic stays in autonomous child leaves.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ADMIN_ANNOUNCEMENTS_ROUTES } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/config/admin_communication_notices_and_announcements.url_config';
import { ADMIN_CAMPAIGNS_ROUTES } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/config/admin_communication_whatsapp_campaigns.url_config';
import { ADMIN_NOTIFICATIONS_ROUTES } from '@/app/frontend_admin/admin_communication/communication_notifications_center/config/admin_communication_notifications_center.url_config';

const NAV_ITEMS = [
  { href: ADMIN_ANNOUNCEMENTS_ROUTES.root, labelKey: 'admin_navigation.AdminNavigation.communicationTabs.notices' },
  { href: ADMIN_CAMPAIGNS_ROUTES.root, labelKey: 'admin_navigation.AdminNavigation.communicationTabs.whatsappCampaigns' },
  { href: ADMIN_NOTIFICATIONS_ROUTES.root, labelKey: 'admin_navigation.AdminNavigation.communicationTabs.notifications' },
] as const;

export default function AdminCommunicationDomainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations();
  return (
    <div className="min-h-full bg-page text-text-primary trainer-aurora-canvas">
      <nav aria-label={t('admin_navigation.AdminNavigation.communicationNavigation')} className="border-b border-border bg-header-translucent backdrop-blur-md px-3 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto trainer-shell-scrollbar" role="navigation">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
                  active
                    ? 'border-primary bg-primary-subtle text-primary-text shadow-card'
                    : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </div>
      </nav>
      {children}
    </div>
  );
}
