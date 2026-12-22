// RESPONSIBILITY: Renders the skeleton loading fallback for gyms comparison.
// DATA FLOW: Next.js route/lifecycle → gyms_comparison/loading.tsx

import AdminGymsComparisonSkeleton from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonSkeleton';

export default function AdminGymsComparisonLoading() {
  return <AdminGymsComparisonSkeleton />;
}
