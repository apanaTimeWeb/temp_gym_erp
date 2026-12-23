// RESPONSIBILITY: Standalone TypeScript stub documenting host contracts consumed by dashboard-overview (budget 4/7).
// FLOW: Offline portability verification only; runtime binds real NestJS host providers via DI.

export interface DashboardOverviewCoreContractsStub {
  apiResponse: 'ApiResponse<SuperadminDashboardApiDataWire>';
  tenantContext: 'PLATFORM_SCOPED';
  rolesGuard: 'UserRole.SUPERADMIN';
  rateLimitGuard: 'AUTHENTICATED_READ';
}
