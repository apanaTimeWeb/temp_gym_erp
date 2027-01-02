import type { Metadata } from 'next';

import MemberMembershipOverviewMain from '@/app/frontend_member/member_membership/membership_overview/components/MemberMembershipOverviewMain';

export const metadata: Metadata = {
  title: 'My Memberships | GymSmart 360 ERP',
  description: 'View your active and past gym membership subscriptions.',
};

export default function MemberMembershipPage() {
  return <MemberMembershipOverviewMain />;
}
