import { describe, expect, it } from 'vitest';
import { ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API } from '@/app/frontend_admin/admin_members/members_blacklist_management/config/admin_members_blacklist_management.url_config';

describe('AdminMembersBlacklistManagement URL path segment boundary', () => {
  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.detail('valid-1')).toBe("/api/v1/admin/blacklist/valid-1");
  });
  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.detail('a/b?x#y')).toBe("/api/v1/admin/blacklist/a%2Fb%3Fx%23y");
  });
  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.detail(id)).toThrow(TypeError);
  });
});
