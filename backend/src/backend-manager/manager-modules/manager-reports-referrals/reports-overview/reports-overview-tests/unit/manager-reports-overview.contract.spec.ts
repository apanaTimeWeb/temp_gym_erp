// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, RBAC, @Idempotent, and RAG projection (Rules 12, 37, 83, 103, 117).
// FLOW: Jest -> class-transformer/class-validator + Nest Reflector metadata + RAG checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerReportsOverviewCommandController } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-controllers/manager-reports-overview-command.controller';
import { ManagerReportsOverviewQueryController } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-controllers/manager-reports-overview-query.controller';
import { ReportsSummaryQueryDto } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-dto/manager-reports-overview-query.dto';
import { mapReportsSummaryToRag } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-mappers/manager-reports-overview-rag.mapper';
import {
  REPORTS_OVERVIEW_MOCK_SCENARIOS,
  SAMPLE_REPORT_SUMMARY,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-tests/fixtures/manager-reports-overview-mock-scenarios';

describe('ManagerReportsOverview — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(REPORTS_OVERVIEW_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });

  it('requires MANAGER role on both controllers and @Idempotent on export endpoint', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerReportsOverviewQueryController)).toEqual([UserRole.MANAGER]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerReportsOverviewCommandController)).toEqual([UserRole.MANAGER]);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, ManagerReportsOverviewCommandController.prototype.requestExport)).toBe(true);
  });

  it('defaults range to this_month and rejects invalid range presets', async () => {
    const valid = plainToInstance(ReportsSummaryQueryDto, {});
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.range).toBe('this_month');

    const bad = plainToInstance(ReportsSummaryQueryDto, { range: 'decade' });
    expect((await validate(bad)).some((e) => e.property === 'range')).toBe(true);
  });

  it('renders anti-100x minor units properly in RAG Markdown output (Rule 117)', () => {
    const md = mapReportsSummaryToRag(SAMPLE_REPORT_SUMMARY);
    expect(md).toContain('INR 5000.00');
    expect(md).toContain('INR 3000.00');
    expect(md).toContain('78.5%');
  });
});
