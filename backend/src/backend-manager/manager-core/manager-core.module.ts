// RESPONSIBILITY: Role-level framework infrastructure container for backend-manager (zero business logic, Rule 2).
// FLOW: BackendManagerModule imports ManagerCoreModule.

import { Module } from '@nestjs/common';

/** Empty infrastructure shell prepared for manager-scoped guards/decorators/interceptors (zero business logic). */
@Module({})
export class ManagerCoreModule {}
