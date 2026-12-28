// RESPONSIBILITY: Ambient host contract declarations for standalone dashboard-overview portability (Rule 0G-D).
// FLOW: Standalone type-check / portability verification ONLY — never imported into production NestJS runtime.

import type { DataSource } from 'typeorm';

export interface CoreDashboardTenantContextContract {
  getGymId(): string;
  getTenantScope(): { gymId?: string; branchId?: string };
  getRequestId(): string;
}

export interface CoreDashboardDataSourceManagerContract {
  getCurrentTenantDataSource(): Promise<DataSource>;
}
