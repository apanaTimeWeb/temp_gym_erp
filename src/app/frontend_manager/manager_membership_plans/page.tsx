// Preserve the historical domain URL by redirecting to the verified canonical leaf route.
import { redirect } from 'next/navigation';

import { MANAGER_MEMBERSHIP_LIFECYCLE_ROUTES } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/config/manager_membership_lifecycle.url_config';

export default function ManagerMembershipPlansDomainRedirectPage() {
  redirect(MANAGER_MEMBERSHIP_LIFECYCLE_ROUTES.PAGES.LIST);
}
