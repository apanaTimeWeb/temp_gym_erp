// RESPONSIBILITY: Role-level framework infrastructure container for backend-trainer (zero business logic, Rule 2).
// FLOW: BackendTrainerModule imports TrainerCoreModule.

import { Module } from '@nestjs/common';

/** Empty infrastructure shell prepared for trainer-scoped guards/decorators/interceptors (zero business logic). */
@Module({})
export class TrainerCoreModule {}
