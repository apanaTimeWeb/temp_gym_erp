// RESPONSIBILITY: Defines query parameter and tenant scope types for Trainer Sessions server state.
export interface TrainerSessionsQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export interface TrainerSessionsListQueryParams { date: string; filter: string; }
