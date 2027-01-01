// Preserve the historical domain URL by redirecting to the verified canonical leaf route.
import { redirect } from 'next/navigation';

import { MANAGER_REPORTS_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/config/manager_reports_overview.url_config';

export default function ManagerReportsReferralsDomainRedirectPage() {
  redirect(MANAGER_REPORTS_OVERVIEW_ROUTES.PAGES.LIST);
}
