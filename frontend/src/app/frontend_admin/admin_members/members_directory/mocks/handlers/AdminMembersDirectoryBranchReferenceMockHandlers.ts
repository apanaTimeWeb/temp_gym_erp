// RESPONSIBILITY: Owns module-local MSW branch reference handling for Admin members.
// DATA FLOW: AdminMembersBranchReferenceApi → module-owned handler → module-owned fixture.

import { http, HttpResponse } from 'msw';
import { MOCK_MEMBERS_BRANCH_REFERENCES } from '@/app/frontend_admin/admin_members/members_directory/mocks/fixtures/AdminMembersDirectoryBranchReferenceMockFixtures';
import { ADMIN_MEMBERS_DIRECTORY_API } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
export const adminMembersBranchReferenceMockHandlers = [
  http.get(`*${ADMIN_MEMBERS_DIRECTORY_API.branchReference}`, ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get('consumer') !== 'members') return;
    return HttpResponse.json({ success: true, message: 'Success', data: { items: MOCK_MEMBERS_BRANCH_REFERENCES } , requestId: globalThis.crypto.randomUUID() });
  }),
];
