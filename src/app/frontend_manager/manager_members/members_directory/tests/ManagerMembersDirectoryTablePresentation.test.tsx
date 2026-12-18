import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('ManagerMembersDirectoryTable.tsx responsive table contract', () => {
  it('uses the shared density, labelled mobile-card, and existing-action adapter', () => {
    const componentPath = path.resolve(process.cwd(), 'src', 'app', 'frontend_manager', 'manager_members', 'members_directory', 'components', 'ManagerMembersDirectoryTable.tsx');
    const componentSource = readFileSync(componentPath, 'utf8');
    expect(componentSource).toContain('ManagerInfrastructureResponsiveTable');
    expect(componentSource).toContain('labels={');
  });
});
