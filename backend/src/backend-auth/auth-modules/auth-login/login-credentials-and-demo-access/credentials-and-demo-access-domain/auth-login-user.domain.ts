// RESPONSIBILITY: Pure framework-free domain model for global ERP user accounts (Rule 89).
// FLOW: Mapper translates AuthUserEntity -> AuthUserDomainModel (never exposes passwordHash to controllers).

/** Pure user account domain model (zero ORM imports, zero credential hashes exposed). */
export interface AuthUserDomainModel {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly phone: string | null;
  readonly mfaEnabled: boolean;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
