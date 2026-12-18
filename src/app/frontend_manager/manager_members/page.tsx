// Preserve the historical domain URL by redirecting to the verified canonical leaf route.
import { redirect } from 'next/navigation';

import { MANAGER_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';

export default function ManagerMembersDomainRedirectPage() {
  redirect(MANAGER_MEMBERS_DIRECTORY_ROUTES.PAGES.LIST);
}
