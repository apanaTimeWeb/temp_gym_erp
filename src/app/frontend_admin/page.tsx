import { redirect } from 'next/navigation';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';

export default function FrontendAdminIndexPage() {
  redirect(ADMIN_NAVIGATION_ROUTES.dashboardOverview);
}
