// RESPONSIBILITY: Complete 8-state mock scenario catalog for communication-whatsapp-campaigns tests.
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero E2E/Selenium).

import { CampaignAudienceCode } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';
export const FIXTURE_TEMPLATE_ID = '33333333-3333-4333-8333-333333333331';
export const FIXTURE_MEMBER_ID = '22222222-2222-4222-8222-222222222221';

export const CAMPAIGNS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: 200,
    success: true,
    data: {
      audienceId: CampaignAudienceCode.PENDING_FEES,
      recipients: [{ id: FIXTURE_MEMBER_ID, name: 'Asha Rao', phone: '••••••3210', branchName: 'Main Branch' }],
    },
  },
  EMPTY: { statusCode: 200, success: true, data: { recipients: [] } },
  UNAUTHORIZED: { statusCode: 401, success: false, data: null, errorCode: 'CAMPAIGNS.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: 403, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: 404, success: false, data: null, errorCode: 'CAMPAIGNS.BRANCH.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: 400, success: false, data: null, errorCode: 'CAMPAIGNS.AUDIENCE.INVALID' },
  SERVER_500: { statusCode: 500, success: false, data: null, errorCode: 'CAMPAIGNS.QUERY.FAILED' },
  TIMEOUT: { statusCode: 504, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
