// RESPONSIBILITY: Ambient host contract declarations for standalone coaching-individual-progress portability (Rule 0G-D).
// FLOW: Standalone type-check / portability verification ONLY — never imported into production NestJS runtime.

import type { DataSource, EntityManager } from 'typeorm';

export interface CoreProgressTenantContextContract {
  getGymId(): string;
  getTenantScope(): { gymId?: string; branchId?: string };
  getRequestId(): string;
}

export interface CoreProgressDataSourceManagerContract {
  getCurrentTenantDataSource(): Promise<DataSource>;
}

export interface CoreProgressUnitOfWorkContract {
  execute<T>(ds: DataSource, work: (session: { manager: EntityManager }) => Promise<T>): Promise<T>;
}

export interface CoreProgressIdempotencyContract {
  executeOnce<T>(
    input: { dataSource: DataSource; actorId: string; tenantScope: string; endpoint: string; idempotencyKey?: string; payload: unknown },
    handler: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ statusCode: number; replayed: boolean; body: T }>;
}

export interface CoreProgressEncryptionContract {
  encrypt(plaintext: string): string;
  decrypt(ciphertext: string): string;
}
