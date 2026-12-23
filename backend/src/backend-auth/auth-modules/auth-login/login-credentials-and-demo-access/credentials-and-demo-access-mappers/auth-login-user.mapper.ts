// RESPONSIBILITY: Pure mapper converting AuthUserEntity <-> AuthUserDomainModel and public AuthLoginPublicUser (Rule 89).
// FLOW: Repositories/Services call mapper -> guarantees passwordHash/mfaSecret never escape persistence layer.

import type { AuthUserDomainModel } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-domain/auth-login-user.domain';
import type { AuthUserEntity } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-user.entity';
import type {
  AuthLoginPublicUser,
  AuthUserMembershipProjection,
} from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-types/auth-login-credentials-and-demo-access.types';

/** Pure mapper enforcing zero secret/hash leakage from MASTER_DB.users (Rules 35 & 89). */
export class AuthLoginUserMapper {
  /** Converts ORM entity into framework-free domain model omitting credentials. */
  static toDomain(entity: AuthUserEntity): AuthUserDomainModel {
    return {
      id: entity.id,
      email: entity.email,
      fullName: entity.fullName,
      phone: entity.phone,
      mfaEnabled: entity.mfaEnabled,
      isActive: entity.isActive,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  /** Builds sanitized frontend AuthUserSchema payload from domain identity + active membership. */
  static toPublicUser(
    user: { id: string; fullName: string; email: string },
    membership: AuthUserMembershipProjection,
  ): AuthLoginPublicUser {
    return {
      id: user.id,
      name: user.fullName,
      email: user.email,
      role: membership.role,
      ...(membership.gymId ? { tenantId: membership.gymId } : {}),
    };
  }
}
