import type { Metadata } from 'next';

import MemberBookingsOverviewMain from '@/app/frontend_member/member_bookings/bookings_overview/components/MemberBookingsOverviewMain';

export const metadata: Metadata = {
  title: 'Plans & Personal Training | GymSmart 360 ERP',
  description: 'View your assigned workout plans, diet plans, PT packages, and coaching sessions.',
};

export default function MemberBookingsPage() {
  return <MemberBookingsOverviewMain />;
}
