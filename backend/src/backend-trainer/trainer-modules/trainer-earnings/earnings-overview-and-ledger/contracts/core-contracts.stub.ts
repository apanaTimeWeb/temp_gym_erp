// RESPONSIBILITY: Ambient host contract declarations for standalone earnings-overview-and-ledger portability (Rule 0G-D).
// FLOW: Standalone type-check / portability verification ONLY — never imported into production NestJS runtime.

import type { DataSource, EntityManager } from 'typeorm';

export interface CoreEarningsTenantContextContract {
  getGymId(): string;
  getTenantScope(): { gymId?: string; branchId?: string };
  getRequestId(): string;
}

export interface CoreEarningsDataSourceManagerContract {
  getCurrentTenantDataSource(): Promise<DataSource>;
}

export interface CoreEarningsUnitOfWorkContract {
  execute<T>(ds: DataSource, work: (session: { manager: EntityManager }) => Promise<T>): Promise<T>;
}

export interface CoreEarningsIdempotencyContract {
  executeOnce<T>(
    input: { dataSource: DataSource; actorId: string; tenantScope: string; endpoint: string; idempotencyKey?: string; payload: unknown },
    handler: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ statusCode: number; replayed: boolean; body: T }>;
}
