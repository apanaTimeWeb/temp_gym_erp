// RESPONSIBILITY: Pure framework-free domain model for Superadmin profile overview (Rule 89).
// FLOW: Mapper converts RawSuperadminProfileRow -> SuperadminAccountProfileDomainModel -> wire DTO.

/** Pure domain model isolating profile business attributes from TypeORM/Express. */
export interface SuperadminAccountProfileDomainModel {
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
