// Preserve the historical domain URL by redirecting to the verified canonical leaf route.
import { redirect } from 'next/navigation';

import { MANAGER_SALES_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_sales_billing/sales_overview/config/manager_sales_overview.url_config';

export default function ManagerSalesBillingDomainRedirectPage() {
  redirect(MANAGER_SALES_OVERVIEW_ROUTES.UI.HOME);
}
