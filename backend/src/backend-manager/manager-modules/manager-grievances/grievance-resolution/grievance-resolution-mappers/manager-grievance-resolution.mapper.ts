// RESPONSIBILITY: Bidirectional Entity <-> Domain <-> Wire mappers for grievance-resolution (Rules 34, 89).
// FLOW: ReadRepo -> GrievanceEntity -> toGrievanceDomain() -> toGrievanceWire() -> ApiSuccess<T>.

import type { GrievanceDomainModel } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-domain/manager-grievance-resolution.domain';
import type { GrievanceEntity } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';
import type {
  GrievanceStatsWire,
  GrievanceTicketWire,
  RawGrievanceStatsRow,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';

/** Converts persisted TypeORM GrievanceEntity into pure framework-free domain model. */
export function toGrievanceDomain(entity: GrievanceEntity): GrievanceDomainModel {
  return {
    id: entity.id,
    gymId: entity.gymId,
    branchId: entity.branchId,
    memberId: entity.memberId ?? null,
    memberName: entity.memberName,
    category: entity.category,
    subject: entity.subject,
    description: entity.description ?? entity.subject,
    status: entity.status,
    resolutionNote: entity.resolutionNote ?? null,
    resolvedById: entity.resolvedById ?? null,
    createdAt: entity.createdAt,
    resolvedAt: entity.resolvedAt ?? null,
    updatedAt: entity.updatedAt,
  };
}

function toSafeIso(value: Date | string | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

/** Projects GrievanceDomainModel into public wire JSON shape matching frontend Zod contract 1:1. */
export function toGrievanceWire(domain: GrievanceDomainModel): GrievanceTicketWire {
  const resolvedIso = toSafeIso(domain.resolvedAt);
  return {
    id: domain.id,
    ...(domain.memberId ? { memberId: domain.memberId } : {}),
    memberName: domain.memberName,
    category: domain.category,
    subject: domain.subject,
    issue: domain.description,
    status: domain.status,
    loggedAt: toSafeIso(domain.createdAt),
    ...(resolvedIso ? { resolvedAt: resolvedIso } : {}),
    ...(domain.resolutionNote ? { resolutionNote: domain.resolutionNote } : {}),
  };
}

/** Converts raw PostgreSQL KPI aggregate row to typed numeric wire object. */
export function toGrievanceStatsWire(row: RawGrievanceStatsRow): GrievanceStatsWire {
  return {
    total: Number(row.total ?? 0),
    open: Number(row.open_count ?? 0),
    resolving: Number(row.resolving_count ?? 0),
    investigating: Number(row.investigating_count ?? 0),
    resolved: Number(row.resolved_count ?? 0),
    closed: Number(row.closed_count ?? 0),
  };
}
