import { redirect } from 'next/navigation';

import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';

/** Redirects the role entry using the existing role-owned navigation route contract. */
export default function FrontendSuperadminIndexPage() {
  redirect(SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.DASHBOARD);
}

