// RESPONSIBILITY: Ambient host contract declarations for standalone operations-member-attendance portability (Rule 0G-D).
// FLOW: Standalone type-check / portability verification ONLY — never imported into production NestJS runtime.

import type { DataSource, EntityManager } from 'typeorm';

export interface CoreMemberAttendanceTenantContextContract {
  getGymId(): string;
  getTenantScope(): { gymId?: string; branchId?: string };
  getRequestId(): string;
}

export interface CoreMemberAttendanceDataSourceManagerContract {
  getCurrentTenantDataSource(): Promise<DataSource>;
}

export interface CoreMemberAttendanceUnitOfWorkContract {
  execute<T>(ds: DataSource, work: (session: { manager: EntityManager }) => Promise<T>): Promise<T>;
}

export interface CoreMemberAttendanceIdempotencyContract {
  executeOnce<T>(
    input: { dataSource: DataSource; actorId: string; tenantScope: string; endpoint: string; idempotencyKey?: string; payload: unknown },
    handler: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ statusCode: number; replayed: boolean; body: T }>;
}
