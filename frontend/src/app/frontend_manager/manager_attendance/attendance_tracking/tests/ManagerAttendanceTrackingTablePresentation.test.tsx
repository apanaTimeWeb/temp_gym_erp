import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('ManagerAttendanceTrackingTable.tsx responsive table contract', () => {
  it('uses the module-owned responsive table adapter with zero cross-module imports', () => {
    const componentPath = path.resolve(
      process.cwd(),
      'src/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingTable.tsx',
    );
    const componentSource = readFileSync(componentPath, 'utf8');
    expect(componentSource).toContain('ManagerAttendanceTrackingResponsiveTable');
    expect(componentSource).toContain('labels={');
    expect(componentSource).not.toContain('manager_infrastructure');
  });
});
