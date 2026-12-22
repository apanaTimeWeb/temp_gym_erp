// RESPONSIBILITY: Server Component entry point for the admin dashboard.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_dashboard/dashboard_overview/page.tsx)

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminDashboardMain from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/main_view/AdminDashboardOverviewMain';

/** Builds localized SEO metadata from the owning dashboard_overview locale bundle. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_dashboard_overview');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

/**
 * DashboardPage is the primary function implementation owned by this Admin module.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default function DashboardPage() {
  return (
      <AdminDashboardMain />
  );
}
