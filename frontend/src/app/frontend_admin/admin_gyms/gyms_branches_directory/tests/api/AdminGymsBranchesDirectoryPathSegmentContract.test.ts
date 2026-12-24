import { describe, expect, it } from 'vitest';
import { ADMIN_GYMS_BRANCHES_DIRECTORY_API } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';

describe('AdminGymsBranchesDirectory URL path segment boundary', () => {
  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_GYMS_BRANCHES_DIRECTORY_API.detail('valid-1')).toBe('/api/v1/admin/branches/valid-1');
  });
  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_GYMS_BRANCHES_DIRECTORY_API.detail('a/b?x#y')).toBe('/api/v1/admin/branches/a%2Fb%3Fx%23y');
  });
  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_GYMS_BRANCHES_DIRECTORY_API.detail(id)).toThrow(TypeError);
  });
});
