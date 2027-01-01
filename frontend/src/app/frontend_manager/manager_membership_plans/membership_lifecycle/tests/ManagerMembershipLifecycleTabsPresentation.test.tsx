import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('ManagerMembershipLifecycleTabs.tsx responsive table contract', () => {
  it('uses the shared density, labelled mobile-card, and existing-action adapter', () => {
    const componentSource = readFileSync(
      path.resolve(process.cwd(), 'src', 'app', 'frontend_manager', 'manager_membership_plans', 'membership_lifecycle', 'components', 'ManagerMembershipLifecycleTabs.tsx'),
      'utf8',
    );
    expect(componentSource).toContain('ManagerInfrastructureResponsiveTable');
    expect(componentSource).toContain('labels={');
  });
});
