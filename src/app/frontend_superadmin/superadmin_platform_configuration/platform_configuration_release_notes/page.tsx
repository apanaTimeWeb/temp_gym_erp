// RESPONSIBILITY: Route-segment entry for platform_configuration_release_notes.
import type { Metadata } from 'next';

import { Suspense } from 'react';

import { SuperadminPlatformConfigurationReleaseNotesMain } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesMain';
import SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Platform Configuration Release Notes | Superadmin',
  description: 'Publish and manage internal platform release notes across Superadmin tenants.',
};

export default function Page() {
  return (
    <Suspense fallback={<SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton />}>
      <SuperadminPlatformConfigurationReleaseNotesMain />
    </Suspense>
  );
}
