// RESPONSIBILITY: Ambient host contract declarations for standalone operations-weekly-availability portability (Rule 0G-D).
// FLOW: Standalone type-check / portability verification ONLY — never imported into production NestJS runtime.

import type { DataSource, EntityManager } from 'typeorm';

export interface CoreAvailTenantContextContract {
  getGymId(): string;
  getTenantScope(): { gymId?: string; branchId?: string };
  getRequestId(): string;
}

export interface CoreAvailDataSourceManagerContract {
  getCurrentTenantDataSource(): Promise<DataSource>;
}

export interface CoreAvailUnitOfWorkContract {
  execute<T>(ds: DataSource, work: (session: { manager: EntityManager }) => Promise<T>): Promise<T>;
}

export interface CoreAvailIdempotencyContract {
  executeOnce<T>(
    input: { dataSource: DataSource; actorId: string; tenantScope: string; endpoint: string; idempotencyKey?: string; payload: unknown },
    handler: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ statusCode: number; replayed: boolean; body: T }>;
}
