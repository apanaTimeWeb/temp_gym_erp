// RESPONSIBILITY: Ambient host contract stubs enabling isolated standalone compilation & verification (Rule 113 & Critical Structure Gate 10).
// WARNING: Test/isolation stub only — NEVER import into production runtime bundles.

import type { DataSource, EntityManager } from 'typeorm';

export interface StubApiSuccess<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
}

export interface StubAppConfigService {
  isProduction(): boolean;
}

export interface StubTenantContextService {
  getRequestId(): string;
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

export interface StubMasterDataSourceProvider {
  getDataSource(): Promise<DataSource>;
}

export interface StubEmailDeliveryService {
  isSmtpConfigured(): boolean;
  sendEmail(email: { to: string; subject: string; text: string }): Promise<{
    readonly delivered: boolean;
    readonly transport: 'smtp' | 'dev_sink';
  }>;
}
