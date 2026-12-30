// RESPONSIBILITY: Unit specs verifying domain normalization, calendar/366d guards, 48h expiry, auth, idempotency replay, outbox event, and safe 500s.
// FLOW: Jest -> domain functions & createDataExportHarness() -> zero network/DB.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  DATA_EXPORT_EVENTS,
  DATA_EXPORT_LIMITS,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-constants/admin-data-export-requests.constants';
import {
  assertExportDateRange,
  computeExportExpiresAt,
  normalizeExportFormat,
  normalizeExportType,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-domain/admin-data-export-requests.domain';
import { CreateDataExportRequestDto } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-dto/admin-data-export-requests-write.dto';
import {
  DataExportBranchNotFoundException,
  DataExportInvalidDatesException,
  DataExportInvalidFormatException,
  DataExportInvalidIdException,
  DataExportInvalidTypeException,
  DataExportMutationFailedException,
  DataExportUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-exceptions/admin-data-export-requests.exceptions';
import {
  DataExportFormat,
  DataExportType,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/data-export-request.entity';
import { createDataExportHarness } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-tests/harness/data-export-requests.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BR_A = '11111111-1111-4111-8111-111111111111';
const USER_A = '99999999-9999-4999-8999-999999999991';
const REQ_ID = 'req-export-001';
const IDEMP_KEY = '55555555-5555-4555-8555-555555555555';

const ACTOR: AuthenticatedActor = {
  userId: USER_A,
  role: UserRole.ADMIN,
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

function mockResponse(): { res: Response; status: jest.Mock; setHeader: jest.Mock } {
  const status = jest.fn();
  const setHeader = jest.fn();
  return { res: { status, setHeader } as unknown as Response, status, setHeader };
}

describe('admin-data-export/data-export-requests Service & Domain', () => {
  it('normalizes canonical SCREAMING_SNAKE_CASE and FE display aliases, rejecting unknowns', () => {
    expect(normalizeExportType('FULL_REPORT')).toBe(DataExportType.FULL_REPORT);
    expect(normalizeExportType('Full Report')).toBe(DataExportType.FULL_REPORT);
    expect(normalizeExportFormat('XLSX')).toBe(DataExportFormat.XLSX);
    expect(normalizeExportFormat('Excel (.xlsx)')).toBe(DataExportFormat.XLSX);
    expect(() => normalizeExportType('UNKNOWN')).toThrow(DataExportInvalidTypeException);
    expect(() => normalizeExportFormat('DOCX')).toThrow(DataExportInvalidFormatException);
  });

  it('validates real calendar dates, ordering, max 366d span, and 48h UTC expiry', () => {
    expect(() => assertExportDateRange('2024-01-01', '2024-12-31')).not.toThrow();
    expect(() => assertExportDateRange('2026-02-30', '2026-03-01')).toThrow(DataExportInvalidDatesException);
    expect(() => assertExportDateRange('2026-10-31', '2026-10-01')).toThrow(DataExportInvalidDatesException);
    expect(() => assertExportDateRange('2025-01-01', '2026-01-02')).toThrow(DataExportInvalidDatesException);

    const now = new Date('2026-12-24T10:00:00.000Z');
    const expiresAt = computeExportExpiresAt(now);
    expect(expiresAt.getTime() - now.getTime()).toBe(DATA_EXPORT_LIMITS.EXPIRY_HOURS * 3_600_000);
  });

  it('enqueues 202 QUEUED export request with EXPORT.DATA.REQUESTED outbox event and replays idempotently', async () => {
    const harness = createDataExportHarness(GYM_A, REQ_ID);
    const firstRes = mockResponse();
    const first = await harness.controller.createExportRequest(
      ACTOR,
      {
        dataType: 'Full Report',
        format: 'Excel (.xlsx)',
        branchId: BR_A,
        targetGym: 'Andheri East',
        fromDate: '2026-10-01',
        toDate: '2026-10-31',
        presetId: 'expenses',
      },
      IDEMP_KEY,
      undefined,
      firstRes.res,
    );

    expect(firstRes.status).toHaveBeenCalledWith(HttpStatus.ACCEPTED);
    expect(firstRes.setHeader).not.toHaveBeenCalled();
    expect(first.success).toBe(true);
    expect(first.data.status).toBe('QUEUED');
    expect(first.data.dataType).toBe(DataExportType.FULL_REPORT);
    expect(first.data.format).toBe(DataExportFormat.XLSX);
    expect(first.data.branchId).toBe(BR_A);
    expect(harness.inserted).toHaveLength(1);
    expect(harness.inserted[0]?.gymId).toBe(GYM_A);
    expect(harness.inserted[0]?.requestedByUserId).toBe(USER_A);
    expect(harness.eventsAndAudits).toHaveLength(1);
    expect(harness.eventsAndAudits[0]?.eventName).toBe(DATA_EXPORT_EVENTS.REQUESTED);

    const secondRes = mockResponse();
    const second = await harness.controller.createExportRequest(
      ACTOR,
      {
        dataType: 'Full Report',
        format: 'Excel (.xlsx)',
        branchId: BR_A,
        fromDate: '2026-10-01',
        toDate: '2026-10-31',
        presetId: 'expenses',
      },
      IDEMP_KEY,
      undefined,
      secondRes.res,
    );
    expect(secondRes.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect(second.data.requestId).toBe(first.data.requestId);
    expect(harness.inserted).toHaveLength(1);
  });

  it('throws 401 when unauthenticated, 400 on bad branchId, 404 on foreign branch, and safe 500 on DB failure', async () => {
    const harness = createDataExportHarness(GYM_A, REQ_ID);
    const { res } = mockResponse();

    await expect(
      harness.controller.createExportRequest(
        undefined,
        { dataType: 'MEMBERS', format: 'CSV', fromDate: '2026-10-01', toDate: '2026-10-31' },
        IDEMP_KEY,
        undefined,
        res,
      ),
    ).rejects.toThrow(DataExportUnauthenticatedException);

    await expect(
      harness.orchestrator.createExportRequest(
        ACTOR,
        { dataType: 'MEMBERS', format: 'CSV', branchId: 'not-a-uuid', fromDate: '2026-10-01', toDate: '2026-10-31' },
        undefined,
      ),
    ).rejects.toThrow(DataExportInvalidIdException);

    harness.readRepo.existsActiveBranch.mockResolvedValueOnce(false);
    await expect(
      harness.orchestrator.createExportRequest(
        ACTOR,
        { dataType: 'MEMBERS', format: 'CSV', branchId: BR_A, fromDate: '2026-10-01', toDate: '2026-10-31' },
        undefined,
      ),
    ).rejects.toThrow(DataExportBranchNotFoundException);

    harness.writeRepo.insertRequest.mockRejectedValueOnce(new Error('raw db error secret'));
    await expect(
      harness.orchestrator.createExportRequest(
        ACTOR,
        { dataType: 'MEMBERS', format: 'CSV', fromDate: '2026-10-01', toDate: '2026-10-31' },
        undefined,
      ),
    ).rejects.toThrow(DataExportMutationFailedException);
  });

  it('rejects malformed dates and blank dataType/format via class-validator', async () => {
    const dto = plainToInstance(CreateDataExportRequestDto, {
      dataType: '   ',
      format: '',
      fromDate: '2026/10/01',
      toDate: 'invalid',
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'dataType' && Boolean(e.constraints?.minLength))).toBe(true);
    expect(errors.some((e) => e.property === 'format' && Boolean(e.constraints?.minLength))).toBe(true);
    expect(errors.some((e) => e.property === 'fromDate' && Boolean(e.constraints?.matches))).toBe(true);
    expect(errors.some((e) => e.property === 'toDate' && Boolean(e.constraints?.matches))).toBe(true);
  });

  it('lists active tenant branches on GET /branches, blocks unauthenticated, and masks DB failures', async () => {
    const harness = createDataExportHarness(GYM_A, REQ_ID);
    await expect(harness.queryController.listBranches(undefined)).rejects.toThrow(DataExportUnauthenticatedException);

    harness.readRepo.listActiveBranches.mockResolvedValueOnce([
      { id: BR_A, name: 'Bandra Flagship', isPrimary: true },
    ]);
    const ok = await harness.queryController.listBranches(ACTOR);
    expect(ok.success).toBe(true);
    expect(ok.data).toEqual([{ id: BR_A, name: 'Bandra Flagship', isPrimary: true }]);
    expect(harness.readRepo.listActiveBranches).toHaveBeenCalledWith(GYM_A);

    harness.readRepo.listActiveBranches.mockRejectedValueOnce(new Error('raw db error'));
    await expect(harness.queryController.listBranches(ACTOR)).rejects.toThrow(DataExportMutationFailedException);
  });
});
