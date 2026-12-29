// RESPONSIBILITY: Unit tests for gyms-branches-directory query service, date-window math, mapper, and RAG PII masking (Rules 11, 101).
// FLOW: Jest -> exercises real service/window/mapper/RAG functions against mocked repositories (zero logic mocked).

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  BRANCH_DIRECTORY_ERROR_CODES,
  BranchMemberDirectoryStatus,
  BranchStaffDirectoryStatus,
  BranchStatus,
  BranchStatusFilter,
  BranchTimeRange,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import { AdminGymsBranchesDirectoryQueryDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-query.dto';
import {
  AdminGymsBranchesDirectoryInvalidBranchIdException,
  AdminGymsBranchesDirectoryInvalidDateRangeException,
  AdminGymsBranchesDirectoryNotFoundException,
  AdminGymsBranchesDirectoryQueryFailedException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';
import {
  mapBranchDetailToRag,
  mapBranchListToRag,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-mappers/admin-gyms-branches-directory-rag.mapper';
import { AdminGymsBranchesDirectoryMapper } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-mappers/admin-gyms-branches-directory.mapper';
import { AdminGymsBranchesDirectoryQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-query.service';
import { resolveBranchDateWindow } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-window.utils';

import type { AdminGymsBranchesDirectoryBreakdownRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-breakdown.repository';
import type { AdminGymsBranchesDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-read.repository';
import type { RawBranchSummaryRow } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory.types';

const SAMPLE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';

const RAW_BRANCH_ROW: RawBranchSummaryRow = {
  id: SAMPLE_BRANCH_ID,
  code: 'AE01',
  name: 'Andheri East',
  gst_number: '27ABCDE1234F1Z1',
  phone: '+919876543210',
  email: 'andheri@example.com',
  address: 'Andheri East, Mumbai',
  city: 'Mumbai',
  state: 'Maharashtra',
  opening_time: '06:00',
  closing_time: '22:00',
  max_capacity: 600,
  timezone: 'Asia/Kolkata',
  currency: 'INR',
  is_primary: true,
  is_active: true,
  gross_revenue_minor: '18500000',
  refunds_minor: '150000',
  expenses_minor: '7200000',
  students_count: 420,
  staff_count: 18,
  current_occupancy: 320,
};

function createService(): {
  service: AdminGymsBranchesDirectoryQueryService;
  readRepo: jest.Mocked<AdminGymsBranchesDirectoryReadRepository>;
  breakdownRepo: jest.Mocked<AdminGymsBranchesDirectoryBreakdownRepository>;
} {
  const readRepo = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByIdOrThrow: jest.fn(),
  } as unknown as jest.Mocked<AdminGymsBranchesDirectoryReadRepository>;
  const breakdownRepo = {
    findRevenueItems: jest.fn(),
    findExpenseItems: jest.fn(),
    findStaffList: jest.fn(),
    findStudentList: jest.fn(),
  } as unknown as jest.Mocked<AdminGymsBranchesDirectoryBreakdownRepository>;
  return {
    service: new AdminGymsBranchesDirectoryQueryService(readRepo, breakdownRepo),
    readRepo,
    breakdownRepo,
  };
}

describe('resolveBranchDateWindow', () => {
  const fixedNow = new Date('2026-09-18T19:30:00.000Z'); // 2026-09-19 01:00 IST

  it('uses branch IANA timezone (Asia/Kolkata) for rolling weekly and monthly windows', () => {
    const monthly = resolveBranchDateWindow(BranchTimeRange.MONTHLY, undefined, undefined, 'Asia/Kolkata', fixedNow);
    expect(monthly.startDate).toBe('2026-09-01');
    expect(monthly.endDate).toBe('2026-09-19');

    const weekly = resolveBranchDateWindow(BranchTimeRange.WEEKLY, undefined, undefined, 'Asia/Kolkata', fixedNow);
    expect(weekly.startDate).toBe('2026-09-13');
    expect(weekly.endDate).toBe('2026-09-19');
  });

  it('rejects missing, impossible calendar, inverted, and oversized custom date ranges', () => {
    expect(() =>
      resolveBranchDateWindow(BranchTimeRange.CUSTOM, undefined, '2026-09-10', 'Asia/Kolkata', fixedNow),
    ).toThrow(AdminGymsBranchesDirectoryInvalidDateRangeException);

    expect(() =>
      resolveBranchDateWindow(BranchTimeRange.CUSTOM, '2026-02-31', '2026-03-05', 'Asia/Kolkata', fixedNow),
    ).toThrow(AdminGymsBranchesDirectoryInvalidDateRangeException);

    expect(() =>
      resolveBranchDateWindow(BranchTimeRange.CUSTOM, '2026-09-20', '2026-09-10', 'Asia/Kolkata', fixedNow),
    ).toThrow(AdminGymsBranchesDirectoryInvalidDateRangeException);

    expect(() =>
      resolveBranchDateWindow(BranchTimeRange.CUSTOM, '2000-01-01', '2026-09-10', 'Asia/Kolkata', fixedNow),
    ).toThrow(AdminGymsBranchesDirectoryInvalidDateRangeException);
  });
});

describe('AdminGymsBranchesDirectoryQueryService', () => {
  it('computes net minor-unit revenue (gross minus refunds) and masks PII in list view', async () => {
    const { service, readRepo } = createService();
    readRepo.findAll.mockResolvedValue([RAW_BRANCH_ROW]);

    const result = await service.findAllBranches({
      range: BranchTimeRange.MONTHLY,
      search: 'Andheri',
      status: BranchStatusFilter.ACTIVE,
    });

    expect(readRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'Andheri', status: BranchStatus.ACTIVE }),
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.revenue).toBe(18350000);
    expect(result[0]?.expenses).toBe(7200000);
    expect(result[0]?.currency).toBe('INR');
    expect(result[0]?.status).toBe(BranchStatus.ACTIVE);
    expect(result[0]?.contactPhone).toBe('***10');
    expect(result[0]?.contactEmail).toBe('a***@example.com');
  });

  it('preserves negative net revenue when refunds exceed settled payments in the window', () => {
    const domain = AdminGymsBranchesDirectoryMapper.toDomain({
      ...RAW_BRANCH_ROW,
      gross_revenue_minor: '100000',
      refunds_minor: '250000',
    });
    expect(domain.revenueMinor).toBe(-150000);
  });

  it('returns unmasked branch detail plus mapped breakdowns when branch belongs to tenant', async () => {
    const { service, readRepo, breakdownRepo } = createService();
    readRepo.findByIdOrThrow.mockResolvedValue(RAW_BRANCH_ROW);
    breakdownRepo.findRevenueItems.mockResolvedValue([
      {
        id: 'rev-1',
        reference_code: 'RCP-101',
        amount_minor: '300000',
        currency: 'INR',
        method: 'UPI',
        tx_date: '2026-09-18',
      },
    ]);
    breakdownRepo.findExpenseItems.mockResolvedValue([
      {
        id: 'exp-1',
        title: 'Electricity',
        category: 'Utilities',
        amount_minor: '180000',
        currency: 'INR',
        expense_date: '2026-09-12',
      },
    ]);
    breakdownRepo.findStaffList.mockResolvedValue([
      {
        id: 'st-1',
        full_name: 'Priya Shah',
        role_code: 'TRAINER',
        designation: 'Senior Trainer',
        status: 'ON_LEAVE',
        shift_start: '14:00',
        shift_end: '22:00',
      },
    ]);
    breakdownRepo.findStudentList.mockResolvedValue([
      {
        id: 'm-1',
        full_name: 'Karan Patel',
        plan_name: 'Gold Annual',
        status: 'EXPIRED',
        join_date: '2025-09-01',
      },
    ]);

    const detail = await service.findBranchByIdOrThrow(SAMPLE_BRANCH_ID, {
      range: BranchTimeRange.MONTHLY,
    });

    expect(detail.contactPhone).toBe('+919876543210');
    expect(detail.contactEmail).toBe('andheri@example.com');
    expect(detail.revenueItems?.[0]?.amount).toBe(300000);
    expect(detail.expenseItems?.[0]?.amount).toBe(180000);
    expect(detail.staffList?.[0]?.shift).toBe('14:00-22:00');
    expect(detail.staffList?.[0]?.status).toBe(BranchStaffDirectoryStatus.ON_LEAVE);
    expect(detail.studentList?.[0]?.status).toBe(BranchMemberDirectoryStatus.EXPIRED);

    const rag = mapBranchDetailToRag(detail);
    expect(rag).not.toContain('+919876543210');
    expect(rag).not.toContain('andheri@example.com');
    expect(rag).toContain('phone=***10');
    expect(rag).toContain('email=a***@example.com');
    expect(mapBranchListToRag([])).toContain('No matching branches found');
  });

  it('throws typed 400 on invalid UUID, rethrows 404 on missing/cross-tenant branch, and maps DB errors to 500', async () => {
    const { service, readRepo } = createService();

    await expect(service.findBranchByIdOrThrow('not-a-uuid', {})).rejects.toThrow(
      AdminGymsBranchesDirectoryInvalidBranchIdException,
    );

    readRepo.findByIdOrThrow.mockRejectedValue(
      new AdminGymsBranchesDirectoryNotFoundException(SAMPLE_BRANCH_ID),
    );
    await expect(service.findBranchByIdOrThrow(SAMPLE_BRANCH_ID, {})).rejects.toMatchObject({
      response: expect.objectContaining({ errorCode: BRANCH_DIRECTORY_ERROR_CODES.NOT_FOUND }),
    });

    readRepo.findAll.mockRejectedValue(new Error('DB connection dropped'));
    await expect(service.findAllBranches({})).rejects.toThrow(
      AdminGymsBranchesDirectoryQueryFailedException,
    );
  });

  it('validates AdminGymsBranchesDirectoryQueryDto and rejects unknown fields', async () => {
    const valid = plainToInstance(AdminGymsBranchesDirectoryQueryDto, {
      range: BranchTimeRange.CUSTOM,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      search: 'Andheri',
      status: 'active',
      format: 'rag',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(AdminGymsBranchesDirectoryQueryDto, {
      range: 'invalid',
      startDate: '01-12-2026',
      status: 'UNKNOWN',
      format: 'csv',
    });
    expect((await validate(invalid)).map((e) => e.property)).toEqual(
      expect.arrayContaining(['range', 'startDate', 'status', 'format']),
    );

    const extra = plainToInstance(AdminGymsBranchesDirectoryQueryDto, { gymId: 'override' });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
