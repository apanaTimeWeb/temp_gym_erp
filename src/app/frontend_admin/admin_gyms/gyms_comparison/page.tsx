// RESPONSIBILITY: Server Component entry point for /frontend_admin/admin_gyms/gyms_comparison.
// DATA FLOW: Next.js route -> metadata -> AdminGymsComparisonMain interactive client view.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminGymsComparisonMain from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_gyms_comparison');
  return {
    title: t('metadata_title'),
    description: t('description'),
  };
}

export default function AdminGymsComparisonPage() {
  return <AdminGymsComparisonMain />;
}
