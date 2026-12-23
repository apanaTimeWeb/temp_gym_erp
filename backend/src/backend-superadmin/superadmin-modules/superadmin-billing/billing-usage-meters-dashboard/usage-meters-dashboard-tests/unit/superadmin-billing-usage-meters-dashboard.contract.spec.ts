// RESPONSIBILITY: Contract tests validating query DTO boundaries, 401 auth rejection, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + QueryController + USAGE_METERS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { SuperadminUsageMetersListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-dto/superadmin-billing-usage-meters-list-query.dto';
import { SuperadminUsageMeterUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-exceptions/superadmin-billing-usage-meters-dashboard.exceptions';
import { USAGE_METERS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-tests/fixtures/superadmin-billing-usage-meters-dashboard.mock-scenarios';
import { createUsageMetersTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-tests/harness/superadmin-billing-usage-meters-dashboard.harness';

describe('billing-usage-meters-dashboard contract & DTO verification', () => {
  it('validates allowed query params and rejects invalid range, date format, or oversized limit', async () => {
    const valid = plainToInstance(SuperadminUsageMetersListQueryDto, {
      range: 'custom',
      from: '2026-12-01',
      to: '2026-12-23',
      page: '1',
      limit: '50',
      format: 'RAG',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.format).toBe('rag');

    const bad = plainToInstance(SuperadminUsageMetersListQueryDto, {
      range: 'yearly',
      from: '01-12-2026',
      limit: '999',
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(3);
  });

  it('rejects unauthenticated GET requests with 401', async () => {
    const h = createUsageMetersTestHarness();
    await expect(
      h.queryController.listUsageMeters(undefined, { page: 1, limit: 50 }),
    ).rejects.toThrow(SuperadminUsageMeterUnauthenticatedException);
  });

  it('maintains canonical 8-state offline mock scenario envelopes', () => {
    expect(USAGE_METERS_MOCK_SCENARIOS.success.success).toBe(true);
    expect(USAGE_METERS_MOCK_SCENARIOS.empty.data).toEqual([]);
    expect(USAGE_METERS_MOCK_SCENARIOS.validationError.validationErrors[0]?.field).toBe('from');
    expect(USAGE_METERS_MOCK_SCENARIOS.unauthorized.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    expect(USAGE_METERS_MOCK_SCENARIOS.forbidden.statusCode).toBe(HttpStatus.FORBIDDEN);
    expect(USAGE_METERS_MOCK_SCENARIOS.serverError.statusCode).toBe(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  });
});
