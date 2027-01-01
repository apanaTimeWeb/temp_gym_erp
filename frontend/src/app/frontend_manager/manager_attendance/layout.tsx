// RESPONSIBILITY: Preserves the Tier3 Attendance domain boundary; business behavior stays in `attendance_tracking/`.
import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';

export default async function ManagerAttendanceDomainLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('MANAGER_ATTENDANCE_TRACKING');
  return <section aria-label={t('COPY_DOMAIN_ARIA_LABEL')} className="min-h-full">{children}</section>;
}
