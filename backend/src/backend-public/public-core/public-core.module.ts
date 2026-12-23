// RESPONSIBILITY: Role-level framework infrastructure module for backend-public (zero business logic, Rule 2).
// FLOW: BackendPublicModule imports PublicCoreModule alongside PublicLandingModule.

import { Module } from '@nestjs/common';

/**
 * Pure framework-infrastructure container for the public role boundary (Rule 2).
 */
@Module({})
export class PublicCoreModule {}
