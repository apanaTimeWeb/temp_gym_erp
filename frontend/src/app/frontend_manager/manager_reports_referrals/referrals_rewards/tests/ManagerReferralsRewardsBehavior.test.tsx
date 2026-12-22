// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_REFERRALS_REWARDS_API } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/config/manager_referrals_rewards.url_config';
import { render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';



import { ManagerReferralsRewardsApi } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.api';
import ManagerReferralsRewardsMain from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/components/ManagerReferralsRewardsMain';
import { resetManagerReferralsRewardsMockState } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/mocks/handlers/ManagerReferralsRewardsMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { managerMswServer.resetHandlers(); resetManagerReferralsRewardsMockState(); });
afterAll(() => managerMswServer.close());

describe('Manager Referrals user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerReferralsRewardsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Referrals & Rewards')).toBeInTheDocument();
    expect(await screen.findByText('Arjun Sharma')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerReferralsRewardsApi.fetchReferrals({ page: 1, limit: 10 });
    expect(response.success).toBe(true);
    expect(response.data?.length ?? 0).toBeGreaterThan(0);
  });
it('renders the referrals empty state from an MSW response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.BASE), () => HttpResponse.json({ success: true, message: 'Empty result', data: [], requestId: crypto.randomUUID(), meta: { totalPages: 1, total: 0, page: 1, limit: 10, hasNextPage: false, hasPrevPage: false } }))
    );
    render(<ManagerMocksTestProviders><ManagerReferralsRewardsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('No referrals found')).toBeInTheDocument();
  });

  it('renders the referrals error state from an MSW failure', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.BASE), () => HttpResponse.json({ success: false, message: 'Simulated failure', data: null, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR, errorCode: 'INTERNAL_ERROR' }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR }))
    );
    render(<ManagerMocksTestProviders><ManagerReferralsRewardsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText(/Simulated failure|Unable to load|Failed to load/i)).toBeInTheDocument();
  });

  it('proves referral search changes the rendered dataset', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerReferralsRewardsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Arjun Sharma')).toBeInTheDocument();
    const search = await screen.findByPlaceholderText('Search Referrer or Referee...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Referral');
    expect(await screen.findByText('No referrals found')).toBeInTheDocument();
  });

  it('recovers from KPI and list 500 failures when Retry buttons are clicked', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let kpiCalls = 0;
    let listCalls = 0;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.KPIS), () => {
        kpiCalls += 1;
        if (kpiCalls === 1) {
          return HttpResponse.json({
            success: false,
            message: 'KPI service unavailable',
            data: null,
            requestId: crypto.randomUUID(),
            statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
            errorCode: 'INTERNAL_ERROR',
          }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR });
        }
        return HttpResponse.json({
          success: true,
          message: 'Recovered KPIs',
          data: { totalReferrals: 5, totalConverted: 3, pendingRewards: 1, claimedRewards: 2, conversionRate: 60, totalRewardsPaidOut: 100000 },
          requestId: crypto.randomUUID(),
        });
      }),
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.BASE), () => {
        listCalls += 1;
        if (listCalls === 1) {
          return HttpResponse.json({
            success: false,
            message: 'Referral list unavailable',
            data: null,
            requestId: crypto.randomUUID(),
            statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
            errorCode: 'INTERNAL_ERROR',
          }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR });
        }
        return HttpResponse.json({
          success: true,
          message: 'Recovered referrals',
          data: [
            {
              id: 'ref-recovered',
              referrerName: 'Recovered Member',
              referrerId: 'MEM-900',
              refereeName: 'Recovered Prospect',
              refereePhone: '9876543210',
              dateReferred: '2026-01-10',
              status: 'JOINED',
              rewardStatus: 'PENDING',
              rewardAmount: 50000,
              rewardType: 'CASH',
            },
          ],
          requestId: crypto.randomUUID(),
          meta: { page: 1, limit: 10, total: 1, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerReferralsRewardsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByTestId('manager_referrals-kpis-error')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_referrals-manager-referrals-main-status')).toBeInTheDocument();

    await user.click(screen.getByTestId('manager_referrals-kpis-retry'));
    await user.click(screen.getByTestId('manager_referrals-manager-referrals-main-button-action'));

    expect(await screen.findByText('Recovered Member')).toBeInTheDocument();
  });

  it('clears active filters from the empty state Clear Filters action', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerReferralsRewardsMain /></ManagerMocksTestProviders>);

    const search = await screen.findByPlaceholderText('Search Referrer or Referee...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Referral');
    expect(await screen.findByTestId('manager_referrals-empty-clear-filters')).toBeInTheDocument();

    await user.click(screen.getByTestId('manager_referrals-empty-clear-filters'));
    expect(await screen.findByText('Arjun Sharma')).toBeInTheDocument();
  });

  it('maps 400 validationErrors inline on the add referral modal and reuses Idempotency-Key on retry', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const seenKeys: Array<string | null> = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_REFERRALS_REWARDS_API.BASE), async ({ request }) => {
        attempt += 1;
        seenKeys.push(request.headers.get('Idempotency-Key'));
        if (attempt === 1) {
          return HttpResponse.json({
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.BAD_REQUEST,
            errorCode: 'VALIDATION_ERROR',
            message: 'Referral validation failed',
            validationErrors: [{ field: 'refereePhone', message: 'Referee phone already referred' }],
            data: null,
          }, { status: StatusCodes.BAD_REQUEST });
        }
        const body = await request.json() as { referrerName: string; referrerId: string; refereeName: string; refereePhone: string };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Referral logged successfully!',
          data: {
            id: 'ref-created-retry',
            referrerName: body.referrerName,
            referrerId: body.referrerId,
            refereeName: body.refereeName,
            refereePhone: body.refereePhone,
            dateReferred: '2026-01-15',
            status: 'PENDING',
            rewardStatus: 'N/A',
            rewardAmount: 50000,
            rewardType: 'CASH',
          },
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerReferralsRewardsMain /></ManagerMocksTestProviders>);
    await user.click(await screen.findByTestId('manager_referrals-manager-referrals-main-button-add-referral'));

    await user.type(screen.getByTestId('manager_referrals-referrals-managerreferralsaddmodal-input-log-new-referral-0'), 'Neha Kapoor');
    await user.type(screen.getByTestId('manager_referrals-referrals-managerreferralsaddmodal-input-log-new-referral-1'), 'MEM-404');
    await user.type(screen.getByTestId('manager_referrals-referrals-managerreferralsaddmodal-input-log-new-referral-2'), 'Rohan Mehta');
    await user.type(screen.getByTestId('manager_referrals-referrals-managerreferralsaddmodal-input-log-new-referral-3'), '9876501234');
    await user.click(screen.getByTestId('manager_referrals-manager-referrals-main-button-submit'));

    expect(await screen.findByTestId('manager_referrals-add-modal-refereePhone-error')).toHaveTextContent('Referee phone already referred');
    expect(screen.getByTestId('manager_referrals-add-modal-root-error')).toHaveTextContent('Referral validation failed');

    await user.click(screen.getByTestId('manager_referrals-manager-referrals-main-button-submit'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[0]).toBe(seenKeys[1]);
  });
});
