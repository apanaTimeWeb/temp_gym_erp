// RESPONSIBILITY: Role-level framework infrastructure container for backend-admin (zero business logic, Rule 2).
// FLOW: BackendAdminModule imports AdminCoreModule.

import { Module } from '@nestjs/common';

/** Empty infrastructure shell prepared for admin-scoped guards/decorators/interceptors (zero business logic). */
@Module({})
export class AdminCoreModule {}
