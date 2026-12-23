// RESPONSIBILITY: Standalone TypeScript stub documenting host contracts consumed by communication-notifications (budget 6/7).
// FLOW: Offline portability verification only; runtime binds real NestJS host providers via DI.

export interface NotificationsCoreContractsStub {
  apiResponse: 'ApiResponse<T>';
  tenantContext: 'PLATFORM_SCOPED';
  rolesGuard: 'UserRole.SUPERADMIN';
  rateLimitGuard: 'AUTHENTICATED_READ | AUTHENTICATED_WRITE';
  idempotencyService: 'IdempotencyService.executeOnce';
  unitOfWorkService: 'UnitOfWorkService.execute';
}
