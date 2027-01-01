// Preserve the historical domain URL by redirecting to the verified canonical leaf route.
import { redirect } from 'next/navigation';

import { MANAGER_MAINTENANCE_REQUESTS_ROUTES } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';

export default function ManagerMaintenanceDomainRedirectPage() {
  redirect(MANAGER_MAINTENANCE_REQUESTS_ROUTES.PAGES.HOME);
}
