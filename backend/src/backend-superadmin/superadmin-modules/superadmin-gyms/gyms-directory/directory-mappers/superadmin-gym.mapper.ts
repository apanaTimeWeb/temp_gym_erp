// RESPONSIBILITY: Maps PlatformGymEntity <-> SuperadminGymDomain <-> SuperadminGymWireRecord (Rules 78, 89).
// FLOW: Repository -> toDomain() -> toWire() -> HTTP ApiSuccess (never exposes aadhaar_encrypted).

import { SuperadminGymDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-domain/superadmin-gym.domain';

import type { PlatformGymEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym.entity';
import type { SuperadminGymWireRecord } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';

/** Pure mapper scrubbing encrypted PII fields before returning API DTOs. */
export class SuperadminGymMapper {
  /** Converts ORM entity to pure domain model. */
  static toDomain(entity: PlatformGymEntity): SuperadminGymDomain {
    return new SuperadminGymDomain(
      entity.id,
      entity.code,
      entity.slug,
      entity.gymName,
      entity.dbName,
      entity.ownerName,
      entity.ownerEmail,
      entity.phone,
      entity.currency,
      entity.timezone,
      entity.billingCycle,
      entity.accessStatus,
      entity.subscriptionState,
      entity.provisioningStatus,
      entity.schemaVersion,
      entity.planLabel,
      entity.memberCount,
      entity.monthlyRevenueMinor,
      entity.city,
      entity.state,
      entity.address,
      entity.postalCode,
      entity.gstNumber,
      entity.trialEndsAt,
      entity.createdAt,
      entity.updatedAt,
    );
  }

  /** Converts pure domain model to wire DTO matching TenantSchema & SuperadminGymsDirectoryTenantTypes. */
  static toWire(domain: SuperadminGymDomain): SuperadminGymWireRecord {
    return {
      id: domain.id,
      code: domain.code,
      name: domain.gymName,
      gymName: domain.gymName,
      tenantSlug: domain.slug,
      databaseName: domain.dbName,
      databaseVersion: domain.schemaVersion,
      ownerName: domain.ownerName,
      ownerEmail: domain.ownerEmail,
      adminEmail: domain.ownerEmail,
      phone: domain.phone,
      currency: domain.currency,
      timezone: domain.timezone,
      billingCycle: domain.billingCycle,
      accessStatus: domain.accessStatus,
      subscriptionState: domain.subscriptionState,
      provisioningStatus: domain.provisioningStatus,
      status: domain.deriveWireStatus(),
      plan: domain.planLabel,
      memberCount: domain.memberCount,
      monthlyRevenue: domain.monthlyRevenueMinor,
      city: domain.city,
      state: domain.state,
      address: domain.address,
      postalCode: domain.postalCode,
      gstNumber: domain.gstNumber,
      trialEndsAt: domain.trialEndsAt ? domain.trialEndsAt.toISOString() : null,
      createdAt: domain.createdAt.toISOString(),
      updatedAt: domain.updatedAt.toISOString(),
    };
  }
}
