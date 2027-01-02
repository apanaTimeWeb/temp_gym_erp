// RESPONSIBILITY: Regression tests for SuperadminBillingRenewalService state re-check, amount validation, BigInt GST, and unpaid PAST_DUE hold.
// FLOW: Jest --runInBand -> verifies renewal cron never resurrects CANCELLED subs, skips zero/negative amounts, or extends expires_at before payment.

import { SuperadminBillingRenewalService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-renewal.service';

import type { AppConfigService } from '@/core/config/app-config.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

interface MockRunner {
  connect: jest.Mock;
  startTransaction: jest.Mock;
  commitTransaction: jest.Mock;
  rollbackTransaction: jest.Mock;
  release: jest.Mock;
  query: jest.Mock;
}

function makeService(dueRows: Record<string, unknown>[], runner: MockRunner): SuperadminBillingRenewalService {
  const ds = {
    query: jest.fn().mockResolvedValue(dueRows),
    createQueryRunner: jest.fn().mockReturnValue(runner),
  };
  const masterDb = { getDataSource: jest.fn().mockResolvedValue(ds) } as unknown as MasterDataSourceProvider;
  const appConfig = { get: jest.fn() } as unknown as AppConfigService;
  return new SuperadminBillingRenewalService(appConfig, masterDb);
}

function makeRunner(): MockRunner {
  return {
    connect: jest.fn().mockResolvedValue(undefined),
    startTransaction: jest.fn().mockResolvedValue(undefined),
    commitTransaction: jest.fn().mockResolvedValue(undefined),
    rollbackTransaction: jest.fn().mockResolvedValue(undefined),
    release: jest.fn().mockResolvedValue(undefined),
    query: jest.fn(),
  };
}

const PAST_EXPIRY = new Date(Date.now() - 86_400_000).toISOString();

describe('SuperadminBillingRenewalService regressions', () => {
  it('skips subscriptions cancelled concurrently before FOR UPDATE lock', async () => {
    const runner = makeRunner();
    runner.query.mockResolvedValueOnce([
      { id: '11111111-1111-4111-8111-111111111111', expires_at: PAST_EXPIRY, status: 'CANCELLED', auto_renew: true, amount_minor: 100000, currency: 'INR' },
    ]);
    const svc = makeService(
      [{ id: '11111111-1111-4111-8111-111111111111', gym_id: '22222222-2222-4222-8222-222222222222', plan_id: '33333333-3333-4333-8333-333333333333', amount_minor: 100000, currency: 'INR', expires_at: PAST_EXPIRY, plan_name: 'Pro', billing_cycle: 'MONTHLY' }],
      runner,
    );

    const summary = await svc.runRenewals('actor-1');
    expect(summary).toEqual({ scanned: 1, renewed: 0, skipped: 1, invoiceIds: [] });
    expect(runner.rollbackTransaction).toHaveBeenCalledTimes(1);
    expect(runner.commitTransaction).not.toHaveBeenCalled();
  });

  it('skips subscriptions with zero or negative amount_minor without creating an invoice', async () => {
    const runner = makeRunner();
    runner.query.mockResolvedValueOnce([
      { id: '11111111-1111-4111-8111-111111111111', expires_at: PAST_EXPIRY, status: 'ACTIVE', auto_renew: true, amount_minor: 0, currency: 'INR' },
    ]);
    const svc = makeService(
      [{ id: '11111111-1111-4111-8111-111111111111', gym_id: '22222222-2222-4222-8222-222222222222', plan_id: '33333333-3333-4333-8333-333333333333', amount_minor: 0, currency: 'INR', expires_at: PAST_EXPIRY, plan_name: 'Pro', billing_cycle: 'MONTHLY' }],
      runner,
    );

    const summary = await svc.runRenewals();
    expect(summary).toEqual({ scanned: 1, renewed: 0, skipped: 1, invoiceIds: [] });
    expect(runner.rollbackTransaction).toHaveBeenCalledTimes(1);
    expect(runner.commitTransaction).not.toHaveBeenCalled();
  });

  it('applies exact BigInt 18% GST for INR and moves subscription to PAST_DUE without advancing expires_at', async () => {
    const runner = makeRunner();
    runner.query
      .mockResolvedValueOnce([
        { id: '11111111-1111-4111-8111-111111111111', expires_at: PAST_EXPIRY, status: 'ACTIVE', auto_renew: true, amount_minor: 100000, currency: 'INR' },
      ])
      .mockResolvedValueOnce([]) // no existing invoice for period
      .mockResolvedValueOnce([]) // INSERT invoice
      .mockResolvedValueOnce([]); // UPDATE subscription
    const svc = makeService(
      [{ id: '11111111-1111-4111-8111-111111111111', gym_id: '22222222-2222-4222-8222-222222222222', plan_id: '33333333-3333-4333-8333-333333333333', amount_minor: 100000, currency: 'INR', expires_at: PAST_EXPIRY, plan_name: 'Pro', billing_cycle: 'MONTHLY' }],
      runner,
    );

    const summary = await svc.runRenewals('actor-12345678');
    expect(summary.renewed).toBe(1);
    expect(summary.skipped).toBe(0);
    const insertParams = runner.query.mock.calls[2][1] as unknown[];
    expect(insertParams[4]).toBe('100000'); // subtotal
    expect(insertParams[5]).toBe('18000');  // 18% GST
    expect(insertParams[6]).toBe('118000'); // total

    const updateSql = String(runner.query.mock.calls[3][0]);
    expect(updateSql).toContain(`'PAST_DUE'`);
    expect(updateSql).not.toContain('expires_at');
    expect(runner.commitTransaction).toHaveBeenCalledTimes(1);
  });

  it('does not apply India 18% GST to non-INR subscriptions', async () => {
    const runner = makeRunner();
    runner.query
      .mockResolvedValueOnce([
        { id: '11111111-1111-4111-8111-111111111111', expires_at: PAST_EXPIRY, status: 'TRIAL', auto_renew: true, amount_minor: 5000, currency: 'USD' },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const svc = makeService(
      [{ id: '11111111-1111-4111-8111-111111111111', gym_id: '22222222-2222-4222-8222-222222222222', plan_id: '33333333-3333-4333-8333-333333333333', amount_minor: 5000, currency: 'USD', expires_at: PAST_EXPIRY, plan_name: 'Starter', billing_cycle: 'MONTHLY' }],
      runner,
    );

    const summary = await svc.runRenewals();
    expect(summary.renewed).toBe(1);
    const insertParams = runner.query.mock.calls[2][1] as unknown[];
    expect(insertParams[4]).toBe('5000');
    expect(insertParams[5]).toBe('0');
    expect(insertParams[6]).toBe('5000');
  });

  it('skips duplicate period invoice idempotently', async () => {
    const runner = makeRunner();
    runner.query
      .mockResolvedValueOnce([
        { id: '11111111-1111-4111-8111-111111111111', expires_at: PAST_EXPIRY, status: 'ACTIVE', auto_renew: true, amount_minor: 100000, currency: 'INR' },
      ])
      .mockResolvedValueOnce([{ id: 'existing-inv' }]);
    const svc = makeService(
      [{ id: '11111111-1111-4111-8111-111111111111', gym_id: '22222222-2222-4222-8222-222222222222', plan_id: '33333333-3333-4333-8333-333333333333', amount_minor: 100000, currency: 'INR', expires_at: PAST_EXPIRY, plan_name: 'Pro', billing_cycle: 'MONTHLY' }],
      runner,
    );

    const summary = await svc.runRenewals();
    expect(summary).toEqual({ scanned: 1, renewed: 0, skipped: 1, invoiceIds: [] });
    expect(runner.rollbackTransaction).toHaveBeenCalledTimes(1);
  });
});
