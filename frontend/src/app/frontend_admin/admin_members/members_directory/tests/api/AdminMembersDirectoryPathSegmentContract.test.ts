import { describe, expect, it } from 'vitest';
import { ADMIN_MEMBERS_DIRECTORY_API } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';

describe('AdminMembersDirectory URL path segment boundary', () => {
  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_MEMBERS_DIRECTORY_API.detail('valid-1')).toBe("/api/v1/admin/members/valid-1");
  });
  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_MEMBERS_DIRECTORY_API.detail('a/b?x#y')).toBe("/api/v1/admin/members/a%2Fb%3Fx%23y");
  });
  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_MEMBERS_DIRECTORY_API.detail(id)).toThrow(TypeError);
  });
});
