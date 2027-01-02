// RESPONSIBILITY: Regression tests for manager-members-directory-ledger.utils fail-loud account init, positive amount validation, and balanced journal posting.
// FLOW: Jest --runInBand -> verifies zero empty-string ledger account fallback and atomic debit/credit parity.

import { BadRequestException, InternalServerErrorException } from '@nestjs/common';

import {
  ensureMembershipSystemAccount,
  postBalancedMembershipLedger,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-ledger.utils';

import type { EntityManager } from 'typeorm';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const PAYMENT_ID = '44444444-4444-4444-8444-444444444444';

describe('manager-members-directory-ledger.utils regressions', () => {
  it('throws 500 InternalServerErrorException instead of returning empty string account ID', async () => {
    const query = jest.fn().mockResolvedValue([]);
    await expect(
      ensureMembershipSystemAccount(
        { query } as unknown as EntityManager,
        GYM_ID,
        'ASSET_CASH',
        'Cash in Hand',
        'ASSET',
      ),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it('rejects zero, negative, and non-integer amounts before writing ledger entries', async () => {
    const query = jest.fn();
    const mgr = { query } as unknown as EntityManager;
    for (const amountMinor of [0, -500, 12.5]) {
      await expect(
        postBalancedMembershipLedger(mgr, {
          gymId: GYM_ID,
          branchId: BRANCH_ID,
          memberId: MEMBER_ID,
          paymentId: PAYMENT_ID,
          amountMinor,
          currency: 'INR',
          method: 'CASH',
          narration: 'Initial payment',
        }),
      ).rejects.toThrow(BadRequestException);
    }
    expect(query).not.toHaveBeenCalled();
  });

  it('posts balanced DEBIT and CREDIT rows using resolved account IDs', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: 'aaaa1111-1111-4111-8111-111111111111' }]) // ASSET_CASH
      .mockResolvedValueOnce([{ id: 'bbbb2222-2222-4222-8222-222222222222' }]) // REV_MEMBERSHIP
      .mockResolvedValueOnce([]); // INSERT ledger_entries
    await postBalancedMembershipLedger({ query } as unknown as EntityManager, {
      gymId: GYM_ID,
      branchId: BRANCH_ID,
      memberId: MEMBER_ID,
      paymentId: PAYMENT_ID,
      amountMinor: 250000,
      currency: 'INR',
      method: 'CASH',
      narration: 'Initial payment',
    });
    expect(query).toHaveBeenCalledTimes(3);
    const insertSql = String(query.mock.calls[2][0]);
    const insertParams = query.mock.calls[2][1] as unknown[];
    expect(insertSql).toContain(`'DEBIT'`);
    expect(insertSql).toContain(`'CREDIT'`);
    expect(insertParams[3]).toBe('aaaa1111-1111-4111-8111-111111111111');
    expect(insertParams[4]).toBe('bbbb2222-2222-4222-8222-222222222222');
    expect(insertParams[5]).toBe('250000');
  });
});
