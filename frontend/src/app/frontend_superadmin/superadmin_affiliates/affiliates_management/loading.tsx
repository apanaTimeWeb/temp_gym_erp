// RESPONSIBILITY: Route-segment loading boundary delegating to the canonical Affiliates Management skeleton.
import SuperadminAffiliatesManagementPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/SuperadminAffiliatesManagementPageSuspenseSkeleton';

/**
 * @description Streams an immediate layout-matched skeleton during initial segment load.
 * @dependencies Uses SuperadminAffiliatesManagementPageSuspenseSkeleton.
 * @edge-case Avoids horizontal overflow across narrow mobile viewports.
 */
export default function Loading() {
  return <SuperadminAffiliatesManagementPageSuspenseSkeleton />;
}
