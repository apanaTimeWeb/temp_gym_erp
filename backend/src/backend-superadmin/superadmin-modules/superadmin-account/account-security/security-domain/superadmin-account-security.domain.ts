// RESPONSIBILITY: Pure framework-free domain model for Superadmin security state (Rule 89).
// FLOW: Mapper converts RawSuperadminSecurityProfileRow -> SuperadminAccountSecurityDomainModel -> wire response.

/** Pure security profile domain model (zero ORM imports, zero password hashes or TOTP secrets). */
export interface SuperadminAccountSecurityDomainModel {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly timezone: string;
  readonly language: string;
  readonly role: 'SUPERADMIN';
  readonly avatarUrl: string | null;
  readonly twoFactorEnabled: boolean;
  readonly lastLoginAt: Date;
  readonly createdAt: Date;
}
