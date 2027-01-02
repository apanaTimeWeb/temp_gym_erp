// RESPONSIBILITY: Ambient host contract stubs enabling isolated standalone compilation (Rule 113 & Gate 10).
// WARNING: Test/isolation stub only — NEVER import into production runtime bundles.

import type { DataSource } from 'typeorm';

export interface StubApiSuccess<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
}

export interface StubTenantContextService {
  getRequestId(): string;
}

export interface StubMasterDataSourceProvider {
  getDataSource(): Promise<DataSource>;
}
