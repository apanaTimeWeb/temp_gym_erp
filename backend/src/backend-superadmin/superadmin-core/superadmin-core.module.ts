// RESPONSIBILITY: Role-level framework infrastructure module for backend-superadmin (zero business logic, Rule 2).
// FLOW: BackendSuperadminModule imports SuperadminCoreModule alongside domain aggregator modules.

import { Module } from '@nestjs/common';

/** Pure framework-infrastructure container for backend-superadmin (Rule 2). */
@Module({})
export class SuperadminCoreModule {}
