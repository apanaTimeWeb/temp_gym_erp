import type { Metadata } from 'next';

import MemberDashboardOverviewMain from '@/app/frontend_member/member_dashboard/dashboard_overview/components/MemberDashboardOverviewMain';

export const metadata: Metadata = {
  title: 'Member Dashboard | GymSmart 360 ERP',
  description: 'View your active membership, monthly visits, payments, and check in with QR.',
};

export default function MemberDashboardPage() {
  return <MemberDashboardOverviewMain />;
}
