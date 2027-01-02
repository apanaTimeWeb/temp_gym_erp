import type { Metadata } from 'next';

import MemberProfileSettingsMain from '@/app/frontend_member/member_profile/profile_settings/components/MemberProfileSettingsMain';

export const metadata: Metadata = {
  title: 'My Profile | GymSmart 360 ERP',
  description: 'Update your contact details, blood group, and emergency contact.',
};

export default function MemberProfilePage() {
  return <MemberProfileSettingsMain />;
}
