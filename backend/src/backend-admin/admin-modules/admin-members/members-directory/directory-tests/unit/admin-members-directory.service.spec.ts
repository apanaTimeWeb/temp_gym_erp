// RESPONSIBILITY: Unit tests verifying masking, tenant isolation, date boundaries, CSV formula safety, export cap, audit, RAG, and fail-closed errors.
// FLOW: Jest -> createMembersDirectoryHarness() -> deterministic assertions (zero skipped or fake tests).

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import {
  MemberExpiryFilter,
  MEMBERS_DIR_ERROR_CODES,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';
import {
  buildMembersCsv,
  computeTenantDateBounds,
  escapeCsvCell,
  normalizeExpiryRange,
  parseStrictCivilDate,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain';
import {
  MembersDirExportLimitException,
  MembersDirInvalidBranchIdException,
  MembersDirInvalidExpiryRangeException,
  MembersDirInvalidIdException,
  MembersDirNotFoundException,
  MembersDirQueryFailedException,
  MembersDirUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions';
import {
  mapMemberDetailToRag,
  mapMembersExportToRag,
  mapMembersListToRag,
  mapMembersSummaryToRag,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory-rag.mapper';
import { MemberStatus } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/member.entity';
import { MEMBERS_DIR_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-tests/fixtures/admin-members-directory-mock-scenarios';
import { createMembersDirectoryHarness } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-tests/harness/members-directory.harness';

import type {
  RawMemberRow,
  RawMembersSummaryRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const REQ_ID = '44444444-4444-4444-8444-444444444444';

const ACTOR: AuthenticatedActor = {
  userId: '55555555-5555-4555-8555-555555555555',
  role: 'ADMIN' as AuthenticatedActor['role'],
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

function makeRawRow(overrides: Partial<RawMemberRow> = {}): RawMemberRow {
  return {
    id: MEMBER_ID,
    member_code: 'MEM-101',
    full_name: 'Aarav Test',
    email: 'aarav.test@example.com',
    phone: '9876543210',
    branch_id: BRANCH_ID,
    branch_name: 'Downtown Main',
    plan_name: 'Annual Pro',
    status: MemberStatus.ACTIVE,
    join_date: '2026-01-10',
    created_at: new Date('2026-01-10T05:00:00Z'),
    expiry_date: '2027-01-10',
    cached_due_minor: 125000,
    currency: 'INR',
    gender: 'Male',
    referral_source: 'Walk-in',
    photo_url: null,
    last_check_in: new Date('2026-12-20T07:00:00Z'),
    total_visits: 18,
    date_of_birth: '1994-05-12',
    address: '42 Secret Street',
    blood_group: 'O+',
    aadhaar_encrypted: 'ENC_AADHAAR',
    assigned_trainer_name: 'Coach Vikram',
    is_pt: true,
    medical_history: 'Mild asthma',
    emergency_contact_name: 'Neha Test',
    emergency_contact_phone: '9998887776',
    is_blacklisted: false,
    blacklist_reason: null,
    ...overrides,
  };
}

function makeSummaryRow(overrides: Partial<RawMembersSummaryRow> = {}): RawMembersSummaryRow {
  return {
    total_members: 10,
    active_members: 7,
    expired_members: 2,
    pending_members: 3,
    expiring_this_week: 1,
    expiring_this_month: 2,
    total_outstanding_minor: 450000,
    distinct_currencies: 1,
    primary_currency: 'INR',
    new_this_month: 4,
    ...overrides,
  };
}

describe('AdminMembersDirectoryQueryService & Controller', () => {
  it('masks phone/email and omits sensitive profile fields in list view', async () => {
    const readRepo = { findPaginated: jest.fn().mockResolvedValue({ rows: [makeRawRow()], total: 1 }) };
    const analyticsRepo = { getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata') };
    const redisCache = {
      buildKey: jest.fn().mockReturnValue('cache-key'),
      get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { controller } = await createMembersDirectoryHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo,
      analyticsRepo,
      redisCache,
    });

    const result = await controller.fetchMembers(ACTOR, { page: 1, limit: 10 });
    expect(result.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    const item = result.data[0];
    expect(item?.phone).toBe('98****3210');
    expect(item?.email).toBe('a***@example.com');
    expect(item?.aadhaar).toBeUndefined();
    expect(item?.medicalHistory).toBeUndefined();
    expect(item?.emergencyContact).toBeUndefined();
    expect(item?.address).toBeUndefined();
    expect(item?.pendingAmountMinor).toBe(125000);
    expect(item?.currency).toBe('INR');
  });

  it('returns masked Aadhaar and full contact on detail view and strips PII in RAG markdown', async () => {
    const readRepo = { findById: jest.fn().mockResolvedValue(makeRawRow()) };
    const encryption = { decrypt: jest.fn().mockReturnValue('123456789012') };
    const { controller } = await createMembersDirectoryHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo,
      encryption,
    });

    const detail = await controller.fetchMemberById(ACTOR, MEMBER_ID, {});
    expect(detail.phone).toBe('9876543210');
    expect(detail.email).toBe('aarav.test@example.com');
    expect(detail.aadhaar).toBe('••••9012');
    expect(detail.emergencyContact).toEqual({ name: 'Neha Test', phone: '9998887776' });

    const ragDetail = mapMemberDetailToRag(detail);
    expect(ragDetail).not.toContain('9876543210');
    expect(ragDetail).not.toContain('aarav.test@example.com');
    expect(ragDetail).not.toContain('9012');
    expect(ragDetail).not.toContain('Mild asthma');
    expect(ragDetail).not.toContain('42 Secret Street');
    expect(mapMembersListToRag([detail])).not.toContain('9876543210');
  });

  it('fails closed on missing actor, invalid IDs, inverted date ranges, and DB outages', async () => {
    const readRepo = {
      findById: jest.fn().mockResolvedValue(null),
      findPaginated: jest.fn().mockRejectedValue(new Error('pg password leaked')),
    };
    const analyticsRepo = { getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata') };
    const redisCache = {
      buildKey: jest.fn().mockReturnValue('k'),
      get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { controller } = await createMembersDirectoryHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo,
      analyticsRepo,
      redisCache,
    });

    await expect(controller.fetchMembers(undefined, {})).rejects.toBeInstanceOf(MembersDirUnauthenticatedException);
    await expect(controller.fetchMemberById(ACTOR, 'not-a-uuid', {})).rejects.toBeInstanceOf(MembersDirInvalidIdException);
    await expect(controller.fetchMemberById(ACTOR, MEMBER_ID, {})).rejects.toBeInstanceOf(MembersDirNotFoundException);
    await expect(controller.fetchSummary(ACTOR, { branchId: 'bad-branch' })).rejects.toBeInstanceOf(MembersDirInvalidBranchIdException);
    await expect(
      controller.fetchMembers(ACTOR, {
        expiryFilter: MemberExpiryFilter.CUSTOM,
        expiryFrom: '2026-12-10',
        expiryTo: '2026-12-01',
      }),
    ).rejects.toBeInstanceOf(MembersDirInvalidExpiryRangeException);

    await expect(controller.fetchMembers(ACTOR, {})).rejects.toBeInstanceOf(MembersDirQueryFailedException);
    try {
      await controller.fetchMembers(ACTOR, {});
    } catch (err) {
      expect(err).toBeInstanceOf(MembersDirQueryFailedException);
      expect((err as Error).message).not.toContain('pg password');
    }
  });

  it('serves summary KPIs with mixed-currency flag and supports cache HIT', async () => {
    const summaryRow = makeSummaryRow({ distinct_currencies: 2, primary_currency: 'INR' });
    const analyticsRepo = {
      getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
      getSummary: jest.fn().mockResolvedValue(summaryRow),
    };
    const redisCache = {
      buildKey: jest.fn().mockReturnValue('summary-key'),
      get: jest
        .fn()
        .mockResolvedValueOnce({ status: CACHE_HEADER_VALUES.MISS, value: null })
        .mockResolvedValueOnce({
          status: CACHE_HEADER_VALUES.HIT,
          value: { ...summaryRow, totalMembers: 10, totalOutstandingMinor: 450000, hasMixedCurrencies: true, currency: 'INR' },
        }),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { controller } = await createMembersDirectoryHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      analyticsRepo,
      redisCache,
    });

    const first = await controller.fetchSummary(ACTOR, {});
    expect(first.hasMixedCurrencies).toBe(true);
    expect(first.totalOutstandingMinor).toBe(450000);
    expect(mapMembersSummaryToRag(first)).toContain('Mixed Currencies Detected: Yes');

    await controller.fetchSummary(ACTOR, {});
    expect(analyticsRepo.getSummary).toHaveBeenCalledTimes(1);
  });

  it('neutralizes CSV formula injection, enforces export limit, and records redacted audit', async () => {
    const recordExportAudit = jest.fn().mockResolvedValue(undefined);
    const readRepo = {
      findForExport: jest
        .fn()
        .mockResolvedValueOnce({
          exceededLimit: false,
          rows: [
            {
              id: MEMBER_ID,
              full_name: '=CMD("calc")',
              branch_name: 'Downtown "Main"',
              plan_name: '+Pro',
              status: MemberStatus.ACTIVE,
              join_date: '2026-01-10',
              created_at: '2026-01-10T00:00:00Z',
              expiry_date: '2027-01-10',
            },
          ],
        })
        .mockResolvedValueOnce({ exceededLimit: true, rows: [] }),
    };
    const analyticsRepo = {
      getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
      recordExportAudit,
    };
    const unitOfWork = {
      execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: unknown }) => Promise<void>) =>
        fn({ manager: {} }),
      ),
    };
    const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) };

    const { controller } = await createMembersDirectoryHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo,
      analyticsRepo,
      unitOfWork,
      tenantDbManager,
    });

    const csv = await controller.exportMembers(ACTOR, { search: 'secret-phone-9876543210' });
    expect(csv).toContain('"\'=CMD(""calc"")"');
    expect(csv).toContain('"Downtown ""Main"""');
    expect(csv).toContain('"\'+Pro"');
    expect(csv).not.toContain('9876543210');
    expect(mapMembersExportToRag(csv)).toContain('Exported Rows: 1');
    expect(recordExportAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        gymId: GYM_ID,
        rowCount: 1,
        filterSummary: expect.objectContaining({ hasSearch: 'true' }),
      }),
    );
    expect(JSON.stringify(recordExportAudit.mock.calls[0]?.[1])).not.toContain('9876543210');

    await expect(controller.exportMembers(ACTOR, {})).rejects.toBeInstanceOf(MembersDirExportLimitException);
  });

  it('validates civil dates, timezone date bounds, CSV helpers, and all 8 mock scenarios', () => {
    expect(parseStrictCivilDate('2026-02-28')).toBe('2026-02-28');
    expect(() => parseStrictCivilDate('2026-02-30')).toThrow(MembersDirInvalidExpiryRangeException);
    expect(() => normalizeExpiryRange('2026-05-10', '2026-05-01')).toThrow(MembersDirInvalidExpiryRangeException);

    // 2026-01-31 20:00 UTC is 2026-02-01 01:30 IST
    const boundsIst = computeTenantDateBounds(new Date('2026-01-31T20:00:00Z'), 'Asia/Kolkata');
    expect(boundsIst.today).toBe('2026-02-01');
    expect(boundsIst.monthStart).toBe('2026-02-01');
    expect(boundsIst.monthEnd).toBe('2026-02-28');
    expect(boundsIst.nextMonthStart).toBe('2026-03-01');

    expect(escapeCsvCell(' \t@SUM(A1)')).toBe('"\' \t@SUM(A1)"');
    expect(buildMembersCsv([])).toBe('"ID","Name","Branch","Plan","Status","Join Date","Expiry Date"');

    const keys = Object.keys(MEMBERS_DIR_MOCK_SCENARIOS);
    expect(keys).toEqual(
      expect.arrayContaining([
        'ACTIVE',
        'EMPTY',
        'UNAUTHORIZED',
        'FORBIDDEN',
        'NOT_FOUND',
        'VALIDATION_ERROR',
        'SERVER_500',
        'TIMEOUT',
      ]),
    );
    expect(MEMBERS_DIR_MOCK_SCENARIOS.SERVER_500.errorCode).toBe(MEMBERS_DIR_ERROR_CODES.QUERY_FAILED);
  });
});
