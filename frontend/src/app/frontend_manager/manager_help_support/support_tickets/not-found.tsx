// RESPONSIBILITY: Not found state for Manager Support Tickets route.
import Link from 'next/link';
import { LifeBuoy } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { MANAGER_SUPPORT_TICKETS_ROUTES } from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';

export default async function ManagerSupportTicketsNotFound() {
  const t = await getTranslations('MANAGER_SUPPORT_TICKETS');
  return (
    <div className="min-h-dvh flex items-center justify-center p-4 sm:p-6">
      <div className="p-8 sm:p-12 text-center space-y-4 max-w-md w-full rounded-2xl border border-border bg-card shadow-card">
        <div className="w-12 h-12 rounded-full bg-input text-text-secondary flex items-center justify-center mx-auto">
          <LifeBuoy size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-lg font-bold text-text-primary">{t('TEXT_404_TITLE')}</h2>
        <p className="text-xs text-text-secondary">{t('TEXT_404_DESCRIPTION')}</p>
        <Link
          href={MANAGER_SUPPORT_TICKETS_ROUTES.PATHS.LEAF}
          className="inline-flex min-h-11 min-w-11 items-center justify-center px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('TEXT_404_RETURN')}
        </Link>
      </div>
    </div>
  );
}
