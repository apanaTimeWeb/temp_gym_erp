// RESPONSIBILITY: Regression tests for blacklist write repository fail-loud insert, member row lock, remaining-ban preservation, and INACTIVE fallback.
// FLOW: Jest --runInBand -> verifies multi-entry GLOBAL ban safety and non-active member status restoration.

import { InternalServerErrorException } from '@nestjs/common';

import { AdminMembersBlacklistManagementWriteRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-write.repository';

import type { EntityManager } from 'typeorm';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const MEMBER_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminMembersBlacklistManagementWriteRepository regressions', () => {
  it('throws 500 InternalServerErrorException when insertEntry returns no ID', async () => {
    const repo = new AdminMembersBlacklistManagementWriteRepository();
    const manager = {
      getRepository: () => ({ insert: jest.fn().mockResolvedValue({ identifiers: [] }) }),
    } as unknown as EntityManager;
    await expect(repo.insertEntry(manager, {})).rejects.toThrow(InternalServerErrorException);
  });

  it('locks member row and keeps BLACKLISTED when another active GLOBAL ban still exists', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: MEMBER_ID }]) // FOR UPDATE member lock
      .mockResolvedValueOnce([{ cnt: 1 }]); // another active GLOBAL ban remains
    const repo = new AdminMembersBlacklistManagementWriteRepository();
    await repo.syncMemberBlacklistStatus({ query } as unknown as EntityManager, GYM_ID, MEMBER_ID, false);
    expect(String(query.mock.calls[0][0])).toContain('FOR UPDATE');
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('falls back to INACTIVE instead of ACTIVE when no ACTIVE/FROZEN/EXPIRED subscription exists', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: MEMBER_ID }]) // FOR UPDATE member lock
      .mockResolvedValueOnce([{ cnt: 0 }]) // zero remaining active GLOBAL bans
      .mockResolvedValueOnce([]); // UPDATE members
    const repo = new AdminMembersBlacklistManagementWriteRepository();
    await repo.syncMemberBlacklistStatus({ query } as unknown as EntityManager, GYM_ID, MEMBER_ID, false);
    expect(query).toHaveBeenCalledTimes(3);
    const updateSql = String(query.mock.calls[2][0]);
    expect(updateSql).toContain(`ELSE 'INACTIVE'::"members_status_enum"`);
    expect(updateSql).not.toContain(`ELSE 'ACTIVE'`);
  });
});
