// RESPONSIBILITY: Module-local MSW handlers mirroring ApiResponse<T> envelope symmetry for communications_compose tests.
// PRESERVED EXPORTS: MOCK_SEGMENT_MEMBERS (src/lib/managerMockHandlers.ts), managerCommunicationsHandlers, resetManagerCommunicationsComposeMockState.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { sendCampaignRequestSchema } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_compose/config/manager_communications_communications_compose.url_config';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES } from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns.constants';
import { MOCK_CAMPAIGNS } from '@/app/frontend_manager/manager_communications/communications_compose/mocks/fixtures/ManagerCommunicationsComposeMockData';
import type { CommCampaign, CommRecipient, CommSegment } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

/** Builds a host-independent MSW wildcard URL pattern while preserving :param extraction. */
export function buildComposeMockApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `*${normalized}`;
}

let mockCampaigns = [...MOCK_CAMPAIGNS];

export const MOCK_SEGMENT_MEMBERS: Record<CommSegment, CommRecipient[]> = {
  all_active: [
    { memberId: 'M001', name: 'Arjun Sharma', phone: '9876543210', email: 'arjun@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-08-01', pendingAmount: 0 },
    { memberId: 'M002', name: 'Priya Mehta', phone: '9876543211', email: 'priya@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-09-15', pendingAmount: 0 },
    { memberId: 'M003', name: 'Rahul Verma', phone: '9876543212', email: 'rahul@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-07-20', pendingAmount: 0 },
    { memberId: 'M004', name: 'Sneha Patil', phone: '9876543213', email: 'sneha@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-10-01', pendingAmount: 0 },
    { memberId: 'M005', name: 'Karan Joshi', phone: '9876543214', email: 'karan@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-08-30', pendingAmount: 0 },
  ],
  expiring_7_days: [
    { memberId: 'M006', name: 'Amit Kumar', phone: '9876543215', email: 'amit@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-06-18', pendingAmount: 0 },
    { memberId: 'M007', name: 'Neha Singh', phone: '9876543216', email: 'neha@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-06-19', pendingAmount: 0 },
    { memberId: 'M008', name: 'Vikram Rao', phone: '9876543217', email: 'vikram@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-06-20', pendingAmount: 0 },
  ],
  expiring_30_days: [
    { memberId: 'M009', name: 'Pooja Nair', phone: '9876543218', email: 'pooja@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-07-10', pendingAmount: 0 },
    { memberId: 'M010', name: 'Suresh Iyer', phone: '9876543219', email: 'suresh@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-07-05', pendingAmount: 0 },
    { memberId: 'M011', name: 'Divya Reddy', phone: '9876543220', email: 'divya@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-07-12', pendingAmount: 0 },
    { memberId: 'M012', name: 'Manish Gupta', phone: '9876543221', email: 'manish@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.ACTIVE, expiryDate: '2025-07-08', pendingAmount: 0 },
  ],
  expired: [
    { memberId: 'M013', name: 'Ravi Shankar', phone: '9876543222', email: 'ravi@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.EXPIRED, expiryDate: '2025-05-30', pendingAmount: 0 },
    { memberId: 'M014', name: 'Anita Desai', phone: '9876543223', email: 'anita@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.EXPIRED, expiryDate: '2025-05-15', pendingAmount: 0 },
    { memberId: 'M015', name: 'Sanjay Patel', phone: '9876543224', email: 'sanjay@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.EXPIRED, expiryDate: '2025-06-01', pendingAmount: 0 },
  ],
  pending_payment: [
    { memberId: 'M016', name: 'Kavita Jain', phone: '9876543225', email: 'kavita@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.PENDING, expiryDate: '2025-07-01', pendingAmount: 150000 },
    { memberId: 'M017', name: 'Deepak Mishra', phone: '9876543226', email: 'deepak@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.PENDING, expiryDate: '2025-06-25', pendingAmount: 200000 },
    { memberId: 'M018', name: 'Sunita Yadav', phone: '9876543227', email: 'sunita@email.com', status: MANAGER_COMMUNICATIONS_CAMPAIGNS_STATUS_VALUES.PENDING, expiryDate: '2025-07-15', pendingAmount: 80000 },
  ],
  custom: [],
};

export let mockCommunicationIdCounter = 1000;
export function resetManagerCommunicationsComposeMockState(): void {
  mockCampaigns = [...MOCK_CAMPAIGNS];
  mockCommunicationIdCounter = 1000;
}

const SEGMENT_ROUTE_PREFIX = MANAGER_COMMUNICATIONS_CAMPAIGNS_API.SEGMENT('placeholder').replace(/\/placeholder$/, '');

export const managerCommunicationsHandlers = [
  http.get(buildComposeMockApiUrl(`${SEGMENT_ROUTE_PREFIX}/:segment`), ({ params }) => {
    const segment = String(params.segment ?? '');
    if (!(segment in MOCK_SEGMENT_MEMBERS)) {
      return HttpResponse.json({
        success: false,
        requestId: crypto.randomUUID(),
        message: 'Unsupported audience segment.',
        data: null,
        errorCode: 'COMM.COMPOSE.INVALID_SEGMENT',
        statusCode: StatusCodes.BAD_REQUEST,
      }, { status: StatusCodes.BAD_REQUEST });
    }
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Segment fetched',
      data: MOCK_SEGMENT_MEMBERS[segment as CommSegment],
    }, { status: StatusCodes.OK });
  }),
  http.post(buildComposeMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), async ({ request }) => {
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
    const parsed = sendCampaignRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return HttpResponse.json({
        success: false,
        requestId: crypto.randomUUID(),
        message: 'Invalid campaign payload',
        data: null,
        errorCode: 'COMM.COMPOSE.VALIDATION_FAILED',
        statusCode: StatusCodes.BAD_REQUEST,
      }, { status: StatusCodes.BAD_REQUEST });
    }
    const payload = parsed.data;
    const nowIso = new Date().toISOString();
    const campaign: CommCampaign = {
      id: `c${mockCommunicationIdCounter++}`,
      title: payload.title,
      channel: payload.channel,
      segment: payload.segment,
      segmentLabel: payload.segmentLabel,
      message: payload.message,
      ...(payload.subject?.trim() ? { subject: payload.subject.trim() } : {}),
      recipientCount: payload.recipientCount,
      sentCount: 0,
      failedCount: 0,
      deliveredCount: 0,
      status: 'scheduled',
      sentAt: nowIso,
      sentBy: 'Manager',
      scheduledAt: nowIso,
    };
    mockCampaigns = [campaign, ...mockCampaigns];
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Campaign queued for delivery.',
      data: campaign,
    }, { status: StatusCodes.CREATED });
  }),
];
