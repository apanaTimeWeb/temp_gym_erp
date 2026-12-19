// RESPONSIBILITY: Feature-owned loading fallback with stable dimensions and translated accessibility status.
'use client';

import { useTranslations } from 'next-intl';

export default function SuperadminCommunicationNotificationsPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_communication_notifications');
  return (
    <section
      role="status"
      aria-label={t('ui.route_loading')}
      aria-busy="true"
      data-testid="communication_notifications-route-loading"
      className="min-w-0 max-w-full overflow-x-hidden min-h-64 rounded-xl border border-border bg-skeleton-base p-6 motion-safe:animate-pulse"
    />
  );
}
