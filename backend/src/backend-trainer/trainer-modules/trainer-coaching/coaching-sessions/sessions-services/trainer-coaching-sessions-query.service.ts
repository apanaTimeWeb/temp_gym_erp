// RESPONSIBILITY: Read-only query service for coaching sessions, assigned members, and booking requests (Rules 12, 56, 62).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> ResponseInterceptor.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_SESSION_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';
import { TrainerSessionStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';
import {
  mapSessionMemberRowToWire,
  mapSessionRowToWire,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-mappers/trainer-coaching-sessions.mapper';
import { TrainerSessionReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-read.repository';

import type { TrainerSessionsListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-dto/trainer-coaching-sessions-query.dto';
import type {
  TrainerBookingRequestWireData,
  TrainerSessionMemberWireData,
  TrainerSessionSimpleResult,
  TrainerSessionWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service for trainer coaching sessions workspace. */
@Injectable()
export class TrainerSessionQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerSessionReadRepository,
  ) {}

  /** Lists coaching sessions scoped to authenticated trainer; returns [] honestly for Group filter. */
  async listSessions(
    actor: AuthenticatedActor,
    query: TrainerSessionsListQueryDto,
  ): Promise<TrainerSessionSimpleResult<TrainerSessionWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerSessionStaffMissingException();
    if (query.filter === 'Group') {
      return { message: TRAINER_SESSION_MESSAGES.LIST_LOADED, data: [] };
    }
    const rows = await this.readRepo.findSessionsForTrainer(gymId, branchId, staff.id, query.date);
    return {
      message: TRAINER_SESSION_MESSAGES.LIST_LOADED,
      data: rows.map(mapSessionRowToWire),
    };
  }

  /** Lists trainer-assigned PT members with remaining/total session counts. */
  async listMembers(
    actor: AuthenticatedActor,
  ): Promise<TrainerSessionSimpleResult<TrainerSessionMemberWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerSessionStaffMissingException();
    const rows = await this.readRepo.findAssignedMembers(gymId, branchId, staff.id);
    return {
      message: TRAINER_SESSION_MESSAGES.MEMBERS_LOADED,
      data: rows.map(mapSessionMemberRowToWire),
    };
  }

  /** Returns honest empty list until a persistent booking_requests table exists (CONTRACT_MISSING). */
  async listBookingRequests(
    actor: AuthenticatedActor,
  ): Promise<TrainerSessionSimpleResult<TrainerBookingRequestWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerSessionStaffMissingException();
    return { message: TRAINER_SESSION_MESSAGES.BOOKING_REQUESTS_LOADED, data: [] };
  }
}
