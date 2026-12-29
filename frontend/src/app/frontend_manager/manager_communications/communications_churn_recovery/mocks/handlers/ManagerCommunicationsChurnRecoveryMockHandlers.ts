// RESPONSIBILITY: Module-local MSW handlers mirroring ApiResponse<T> envelope symmetry for churn-recovery isolated tests.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { winBackMessageRequestSchema } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/config/manager_communications_communications_churn_recovery.url_config';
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
        errorCode: 'COMM.CHURN_RECOVERY.VALIDATION_FAILED',
        statusCode: StatusCodes.BAD_REQUEST,
      }, { status: StatusCodes.BAD_REQUEST });
    }
    const payload = parsed.data;
    const targetMember = mockCancelledMembers.find((member) => member.memberId === payload.memberId);
    if (!targetMember) {
      return HttpResponse.json({
        success: false,
        requestId: crypto.randomUUID(),
        message: 'Target member not found',
        data: null,
        errorCode: 'COMM.CHURN_RECOVERY.MEMBER_NOT_FOUND',
        statusCode: StatusCodes.NOT_FOUND,
      }, { status: StatusCodes.NOT_FOUND });
    }
    const nowIso = new Date().toISOString();
    const campaign: CommCampaign = {
      id: `wb-${mockWinBackIdCounter++}`,
      title: `Win-Back: ${targetMember.name}`,
      channel: payload.channel,
      segment: 'expired',
      segmentLabel: 'Win-Back (Lost)',
      message: payload.message,
      ...(payload.subject.trim() ? { subject: payload.subject.trim() } : {}),
      recipientCount: 1,
      sentCount: 0,
      failedCount: 0,
      deliveredCount: 0,
      status: 'scheduled',
      sentAt: nowIso,
      sentBy: 'Manager',
      scheduledAt: nowIso,
    };
    mockCancelledMembers = mockCancelledMembers.map((member) =>
      member.memberId === payload.memberId ? { ...member, lastContactedAt: nowIso } : member,
    );
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Win-back outreach queued for delivery.',
      data: campaign,
    }, { status: StatusCodes.CREATED });
  }),
];
