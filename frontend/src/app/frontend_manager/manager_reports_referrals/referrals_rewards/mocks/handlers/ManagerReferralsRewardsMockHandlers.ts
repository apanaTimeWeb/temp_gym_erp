// RESPONSIBILITY: Provides MSW mock HTTP handlers with idempotency replay semantics for referrals_rewards tests.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MANAGER_REFERRALS_REWARDS_API } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/config/manager_referrals_rewards.url_config';



import { MANAGER_REFERRALS_REWARDS_STATUS_VALUES } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/manager_referrals_rewards.constants';
import { MANAGER_REFERRAL_REWARD_STATUS_CLAIMED } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/manager_referrals_rewards.constants';
import { MOCK_REFERRALS, MOCK_REFERRALS_KPIS } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/mocks/fixtures/ManagerReferralsRewardsMockData';
import type { ManagerReferral, CreateReferralDto } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/types/manager_referrals_rewards.types';


let mockReferralIdCounter = 1000;
let mockReferrals = structuredClone(MOCK_REFERRALS);
const claimedKeys = new Set<string>();
const createKeys = new Map<string, { fingerprint: string; response: ManagerReferral }>();

async function safeParseJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json() as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function invalidJsonResponse() {
  return HttpResponse.json(
    { success: false, message: 'Request body must be a valid JSON object', data: null, errorCode: 'REFERRALS.PAYLOAD.INVALID_JSON', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() },
    { status: StatusCodes.BAD_REQUEST },
  );
}

/**
 * @description Provides the ManagerReferralsRewardsMockHandlers implementation for the referrals module.
 * @dependencies Module-local contracts and approved host infrastructure only (no cross-submodule imports).
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export function resetManagerReferralsRewardsMockState(): void {
  mockReferralIdCounter = 1000;
  mockReferrals = structuredClone(MOCK_REFERRALS);
  claimedKeys.clear();
  createKeys.clear();
}

export const managerReferralsHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.KPIS), () => {
    const totalReferrals = mockReferrals.length;
    const totalConverted = mockReferrals.filter((item) => item.status === 'JOINED').length;
    const conversionRate = totalReferrals > 0 ? Math.round((totalConverted / totalReferrals) * 1000) / 10 : 0;
    return HttpResponse.json({
      success: true,
      message: 'KPIs fetched',
      data: {
        ...MOCK_REFERRALS_KPIS,
        totalReferrals,
        totalConverted,
        pendingRewards: mockReferrals.filter((item) => item.rewardStatus === 'PENDING').length,
        claimedRewards: mockReferrals.filter((item) => item.rewardStatus === 'CLAIMED').length,
        conversionRate,
        totalRewardsPaidOut: mockReferrals.filter((item) => item.rewardStatus === 'CLAIMED').reduce((sum, item) => sum + item.rewardAmount, 0),
      },
      requestId: crypto.randomUUID(),
    });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.BASE), ({ request }) => {
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get('page') || '1') || 1);
    const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit') || '10') || 10));
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const status = (url.searchParams.get('status') || '').trim().toUpperCase();
    const filtered = mockReferrals.filter((ref) => {
      const matchesSearch = !search || `${ref.referrerName} ${ref.refereeName} ${ref.refereePhone}`.toLowerCase().includes(search);
      const matchesStatus = !status || status === 'ALL' || ref.status === status;
      return matchesSearch && matchesStatus;
    });
    const start = (page - 1) * limit;
    const totalPages = filtered.length === 0 ? 0 : Math.ceil(filtered.length / limit);
    return HttpResponse.json({
      success: true,
      message: 'Referrals fetched',
      data: filtered.slice(start, start + limit),
      requestId: crypto.randomUUID(),
      meta: { page, limit, total: filtered.length, totalPages, hasNextPage: totalPages > 0 && page < totalPages, hasPrevPage: totalPages > 0 && page > 1 },
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.BASE), async ({ request }) => {
    const rawDto = await safeParseJsonObject(request);
    if (!rawDto) return invalidJsonResponse();
    const dto = rawDto as unknown as CreateReferralDto;
    const key = request.headers.get('Idempotency-Key');
    if (!key) return HttpResponse.json({ success: false, message: 'Idempotency-Key is required', data: null, errorCode: 'IDEMPOTENCY_KEY_REQUIRED', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() }, { status: StatusCodes.BAD_REQUEST });
    const fingerprint = JSON.stringify(dto);
    const previous = createKeys.get(key);
    if (previous) {
      return previous.fingerprint === fingerprint
        ? HttpResponse.json({ success: true, message: 'Referral already created', data: previous.response, requestId: crypto.randomUUID() }, { status: StatusCodes.CREATED, headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } })
        : HttpResponse.json({ success: false, message: 'Idempotency key payload conflict', data: null, errorCode: 'IDEMPOTENCY_CONFLICT', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() }, { status: StatusCodes.CONFLICT });
    }
    const newRef: ManagerReferral = {
      id: `ref-${mockReferralIdCounter++}`,
      referrerName: dto.referrerName,
      referrerId: dto.referrerId,
      refereeName: dto.refereeName,
      refereePhone: dto.refereePhone,
      dateReferred: new Date().toISOString().split('T')[0] || '',
      status: MANAGER_REFERRALS_REWARDS_STATUS_VALUES.PENDING,
      rewardStatus: 'N/A',
      rewardAmount: 50000,
      rewardType: 'CASH' };
    mockReferrals = [newRef, ...mockReferrals];
    createKeys.set(key, { fingerprint, response: newRef });
    return HttpResponse.json({ success: true, message: 'Referral logged successfully!', data: newRef, requestId: crypto.randomUUID() }, { status: StatusCodes.CREATED });
  }),

  http.post(ManagerInfrastructureMockApiUrl(`${MANAGER_REFERRALS_REWARDS_API.BASE}/:id/claim`), ({ params, request }) => {
    const { id } = params;
    const idx = mockReferrals.findIndex(r => r.id === id);
    const key = request.headers.get('Idempotency-Key');
    if (!key) return HttpResponse.json({ success: false, message: 'Idempotency-Key is required', data: null, errorCode: 'IDEMPOTENCY_KEY_REQUIRED', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() }, { status: StatusCodes.BAD_REQUEST });
    const claimScope = `${String(id)}:${key}`;
    if (claimedKeys.has(claimScope)) {
      return HttpResponse.json({ success: true, message: 'Reward already claimed', data: idx >= 0 ? mockReferrals[idx] : null, requestId: crypto.randomUUID() }, { headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } });
    }
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Referral not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: crypto.randomUUID() }, { status: StatusCodes.NOT_FOUND });
    }
    if (mockReferrals[idx]!.status !== 'JOINED' || mockReferrals[idx]!.rewardStatus !== 'PENDING') {
      return HttpResponse.json({ success: false, message: 'Referral is not eligible for reward claim', data: null, errorCode: 'REWARD_NOT_ELIGIBLE', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() }, { status: StatusCodes.CONFLICT });
    }
    claimedKeys.add(claimScope);
    mockReferrals[idx] = { ...mockReferrals[idx]!, rewardStatus: MANAGER_REFERRAL_REWARD_STATUS_CLAIMED } as ManagerReferral;
    return HttpResponse.json({
      success: true,
      message: 'Reward claimed successfully!',
      data: mockReferrals[idx], requestId: crypto.randomUUID()
    });
  })
];
