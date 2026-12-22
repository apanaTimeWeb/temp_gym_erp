// RESPONSIBILITY: Loading skeleton for Manager Support Tickets route.
import { getTranslations } from 'next-intl/server';
import ManagerTableSkeleton from '@/components/ui/manager_table_skeleton/ManagerTableSkeleton';

const KPI_SKELETON_KEYS = ['total', 'open', 'in-progress', 'resolved'] as const;

export default async function ManagerSupportTicketsLoading() {
  const t = await getTranslations('MANAGER_SUPPORT_TICKETS');
  return (
    <div role="status" className="min-h-dvh p-4 sm:p-6 space-y-6 max-w-7xl mx-auto motion-safe:animate-pulse" aria-busy="true" aria-label={t('TEXT_LOADING')}>
      <div className="h-8 w-64 bg-skeleton-base rounded-lg" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KPI_SKELETON_KEYS.map((key) => (
          <div key={key} className="h-20 bg-skeleton-base rounded-xl" />
        ))}
      </div>
      <ManagerTableSkeleton rows={5} />
    </div>
  );
}
