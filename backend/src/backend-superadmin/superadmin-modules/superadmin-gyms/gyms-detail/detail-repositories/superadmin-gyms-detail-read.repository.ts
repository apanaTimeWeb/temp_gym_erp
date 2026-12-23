// RESPONSIBILITY: WET parameterized read queries for gyms-detail without sibling imports or duplicate entities (Rules 7, 39A).
// FLOW: Orchestrator -> SuperadminGymsDetailReadRepository -> MASTER_DB.platform_gyms & platform_gym_lifecycle_events.

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  RawGymActivityRow,
  RawGymDetailRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Read-only repository executing parameterized SQL directly against gyms-directory-owned tables. */
@Injectable()
export class SuperadminGymsDetailReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Loads active platform_gyms row and latest 20 lifecycle events. */
  async fetchGymOverviewRows(
    gymId: string,
  ): Promise<{ gym: RawGymDetailRow | null; activities: RawGymActivityRow[] }> {
    const ds = await this.masterDb.getDataSource();
    const gyms = (await ds.query(
      `SELECT "id", "gym_name", "access_status", "subscription_state", "owner_name", "owner_email",
              "phone", "created_at", "address", "city", "state", "postal_code", "gst_number",
              "trial_ends_at", "member_count", "monthly_revenue_minor", "currency", "plan_label", "schema_version"
       FROM "platform_gyms"
       WHERE "id" = $1 AND "deleted_at" IS NULL
       LIMIT 1`,
      [gymId],
    )) as RawGymDetailRow[];

    const gym = gyms[0] ?? null;
    if (!gym) {
      return { gym: null, activities: [] };
    }

    const activities = (await ds.query(
      `SELECT "event_type", "to_value", "created_at"
       FROM "platform_gym_lifecycle_events"
       WHERE "gym_id" = $1
       ORDER BY "created_at" DESC
       LIMIT 20`,
      [gymId],
    )) as RawGymActivityRow[];

    return { gym, activities };
  }
}
