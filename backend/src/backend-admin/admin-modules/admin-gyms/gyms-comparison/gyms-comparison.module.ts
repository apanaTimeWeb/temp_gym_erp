// RESPONSIBILITY: Feature NestJS module for admin-gyms/gyms-comparison (strict read-only; zero exports).
// FLOW: AdminGymsModule imports GymsComparisonModule.

import { Module } from '@nestjs/common';

import { AdminGymsComparisonQueryController } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-controllers/admin-gyms-comparison-query.controller';
import { AdminGymsComparisonReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-repositories/admin-gyms-comparison-read.repository';
import { AdminGymsComparisonQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-services/admin-gyms-comparison-query.service';

/** Autonomous read-only branch comparison module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminGymsComparisonQueryController],
  providers: [
    AdminGymsComparisonReadRepository,
    AdminGymsComparisonQueryService,
  ],
})
export class GymsComparisonModule {}
