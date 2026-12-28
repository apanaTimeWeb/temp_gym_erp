// RESPONSIBILITY: Ambient host contract declarations for standalone coaching-workout-plans portability (Rule 0G-D).
// FLOW: Standalone type-check / portability verification ONLY — never imported into production NestJS runtime.

import type { EntityManager } from 'typeorm';

export interface CoreTenantContextContract {
  gymId: string | null;
  branchId: string | null;
  userId: string;
  role: string;
}

export interface CoreTenantDataSourceManagerContract {
  getCurrentTenantDataSource(): Promise<{ manager: EntityManager }>;
}

export interface CoreUnitOfWorkContract {
  execute<T>(work: (manager: EntityManager) => Promise<T>): Promise<T>;
}

export interface CoreIdempotencyResultContract<T> {
  statusCode: number;
  replayed: boolean;
  body: T;
}

export interface CoreIdempotencyContract {
  execute<T>(input: {
    actorId: string;
    tenantScope: string;
    endpoint: string;
    idempotencyKey?: string;
    payload: unknown;
    execute: () => Promise<{ statusCode: number; body: T }>;
  }): Promise<CoreIdempotencyResultContract<T>>;
}
