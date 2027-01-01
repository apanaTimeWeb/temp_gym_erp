import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('ManagerReportsOverviewAttendanceTable.tsx responsive table contract', () => {
  it('uses the shared density, labelled mobile-card, and existing-action adapter', () => {
    const componentSource = readFileSync(
      path.resolve(process.cwd(), 'src', 'app', 'frontend_manager', 'manager_reports_referrals', 'reports_overview', 'components', 'ManagerReportsOverviewAttendanceTable.tsx'),
      'utf8',
    );
    expect(componentSource).toContain('ManagerInfrastructureResponsiveTable');
    expect(componentSource).toContain('labels={');
  });
});
