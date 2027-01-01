import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ManagerMembersDirectoryFormatCurrency } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryFormatters';

describe('ManagerMembersDirectoryModalMembershipFields anti-100x joiningFee regression (BUG-0413)', () => {
  it('passes integer minor-unit joiningFee directly to currency formatter without multiplying by 100', () => {
    const filePath = path.resolve(
      process.cwd(),
      'src',
      'app',
      'frontend_manager',
      'manager_members',
      'members_directory',
      'components',
      'ManagerMembersDirectoryModalMembershipFields.tsx',
    );
    const source = readFileSync(filePath, 'utf8');
    expect(source).not.toMatch(/joiningFee\s*\|\|\s*0\)\s*\*\s*100/);
    expect(source).toContain('ManagerMembersDirectoryFormatCurrency(selectedPlan?.joiningFee || 0');
    expect(ManagerMembersDirectoryFormatCurrency(50000, 'INR', 'en-IN')).toContain('500.00');
    expect(ManagerMembersDirectoryFormatCurrency(50000, 'INR', 'en-IN')).not.toContain('50,000');
  });
});
