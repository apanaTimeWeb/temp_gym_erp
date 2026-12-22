// RESPONSIBILITY: Module-local MSW handlers mirroring ApiResponse<T> envelope symmetry for churn-recovery isolated tests.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { winBackMessageRequestSchema } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/config/manager_communications_communications_churn_recovery.url_config';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns.constants';
import { MOCK_CANCELLED_MEMBERS, MOCK_CANCELLATIONS_KPI } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/mocks/fixtures/ManagerCommunicationsChurnRecoveryMockData';
import type { ChurnedMember, CommCampaign } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_communications_churn_recovery.types';

/** Builds a host-independent MSW wildcard URL pattern so tests run identically without manager_infrastructure. */
export function buildChurnRecoveryMockApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `*${normalized}`;
}

let mockCancelledMembers: ChurnedMember[] = [...MOCK_CANCELLED_MEMBERS];
let mockWinBackIdCounter = 1000;

export function resetManagerCommunicationsChurnRecoveryMockState(): void {
  mockCancelledMembers = [...MOCK_CANCELLED_MEMBERS];
  mockWinBackIdCounter = 1000;
}

/** Churn-recovery handlers own churn reads and the win-back send outcome; they do not write campaign history. */
export const managerCommunicationsHandlers = [
  http.get(buildChurnRecoveryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CHURNED_MEMBERS), () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Churned members fetched',
      data: mockCancelledMembers,
    }, { status: StatusCodes.OK })),
  http.get(buildChurnRecoveryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CHURN_KPIS), () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Churn KPIs fetched',
      data: MOCK_CANCELLATIONS_KPI,
    }, { status: StatusCodes.OK })),
  http.post(buildChurnRecoveryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.WIN_BACK), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey || !idempotencyKey.trim()) {
      return HttpResponse.json({
        success: false,
        requestId: crypto.randomUUID(),
        message: 'Missing Idempotency-Key header',
        data: null,
        errorCode: 'MISSING_IDEMPOTENCY_KEY',
        statusCode: StatusCodes.BAD_REQUEST,
      }, { status: StatusCodes.BAD_REQUEST });
    }
    const raw = await request.json();
    const parsed = winBackMessageRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return HttpResponse.json({
        success: false,
        requestId: crypto.randomUUID(),
        message: 'Invalid win-back payload',
        data: null,
        errorCode: 'VALIDATION_ERROR',
        statusCode: StatusCodes.BAD_REQUEST,
      }, { status: StatusCodes.BAD_REQUEST });
    }
    const payload = parsed.data;
    const nowIso = new Date().toISOString();
    const campaign: CommCampaign = {
      id: `wb-${mockWinBackIdCounter++}`,
      title: `Win-Back: ${payload.memberName}`,
      channel: payload.channel,
      segment: 'expired',
      segmentLabel: 'Win-Back (Lost)',
      message: payload.message,
      subject: payload.subject,
      recipientCount: 1,
      sentCount: 1,
      failedCount: 0,
      deliveredCount: 1,
      status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.SENT,
      sentAt: nowIso,
      sentBy: 'Manager',
    };
    mockCancelledMembers = mockCancelledMembers.map((member) =>
      member.memberId === payload.memberId ? { ...member, lastContactedAt: nowIso } : member,
    );
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Win-back message sent',
      data: campaign,
    }, { status: StatusCodes.OK });
  }),
];
