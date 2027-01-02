// RESPONSIBILITY: Ambient host contract stubs enabling isolated standalone compilation (Rule 113 & Gate 10).
// WARNING: Test/isolation stub only — NEVER import into production runtime bundles.

import type { DataSource, EntityManager } from 'typeorm';

export interface StubApiSuccess<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
}

export interface StubTenantContextService {
  getGymId(): string;
  getRequestId(): string;
}

export interface StubTenantDataSourceManagerService {
  getCurrentTenantDataSource(): Promise<DataSource>;
}

export interface StubTransactionSession {
  readonly manager: EntityManager;
  onAfterCommit(hook: () => Promise<void> | void): void;
}

export interface StubUnitOfWorkService {
  execute<T>(
    dataSource: DataSource,
    work: (session: StubTransactionSession) => Promise<T>,
  ): Promise<T>;
}
