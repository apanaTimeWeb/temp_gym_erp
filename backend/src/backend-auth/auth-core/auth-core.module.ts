// RESPONSIBILITY: Role-level framework infrastructure module for backend-auth (zero business logic, Rule 2).
// FLOW: BackendAuthModule imports AuthCoreModule alongside domain aggregator modules.

import { Module } from '@nestjs/common';

/** Pure framework-infrastructure container for backend-auth (Rule 2). */
@Module({})
export class AuthCoreModule {}
