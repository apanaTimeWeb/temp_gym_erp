// RESPONSIBILITY: Ambient host contract declarations for standalone coaching-progress-comparison portability (Rule 0G-D).
// FLOW: Standalone type-check / portability verification ONLY — never imported into production NestJS runtime.

import type { DataSource } from 'typeorm';

export interface CoreComparisonTenantContextContract {
  getGymId(): string;
  getTenantScope(): { gymId?: string; branchId?: string };
}

export interface CoreComparisonDataSourceManagerContract {
  getCurrentTenantDataSource(): Promise<DataSource>;
}
