// RESPONSIBILITY: Pure bidirectional mapper between InquiryEntity, InquiryDomainModel, and wire DTOs (Rules 89, 109).
// FLOW: Repositories -> toDomain() -> Services -> toWire() -> Controllers (zero ORM leakage outside repositories).

import type { InquiryDomainModel } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-domain/manager-inquiries-pipeline.domain';
import type {
  InquiryEntity,
  InquiryFollowUpLogEntry,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';
import type {
  InquiryPlanSnapshotWire,
  InquiryStatsWire,
  InquiryWire,
  RawInquiryStatsRow,
  RawMembershipPlanRow,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';

/** Converts a TypeORM InquiryEntity into a pure InquiryDomainModel (Rule 89). */
export function toInquiryDomain(entity: InquiryEntity): InquiryDomainModel {
  const logs: InquiryFollowUpLogEntry[] = Array.isArray(entity.followUpLogs)
    ? entity.followUpLogs.map((entry) => ({
        date: String(entry.date),
        note: String(entry.note),
      }))
    : [];

  return {
    id: entity.id,
    gymId: entity.gymId,
    branchId: entity.branchId,
    planId: entity.planId,
    convertedMemberId: entity.convertedMemberId,
    fullName: entity.fullName,
    phone: entity.phone,
    email: entity.email,
    interest: entity.interest,
    source: entity.source,
    notes: entity.notes,
    followUpDate: entity.followUpDate,
    followUpLogs: logs,
    status: entity.status,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

function toSafeIso(value: Date | string | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

/** Converts a pure InquiryDomainModel into the frontend-contracted InquiryWire shape. */
export function toInquiryWire(domain: InquiryDomainModel): InquiryWire {
  return {
    id: domain.id,
    name: domain.fullName,
    phone: domain.phone,
    ...(domain.email ? { email: domain.email } : {}),
    interest: domain.interest,
    status: domain.status,
    ...(domain.source ? { source: domain.source } : {}),
    ...(domain.notes ? { notes: domain.notes } : {}),
    ...(domain.followUpDate ? { followUpDate: domain.followUpDate } : {}),
    createdAt: toSafeIso(domain.createdAt),
    followUpLogs: domain.followUpLogs,
    ...(domain.convertedMemberId ? { convertedMemberId: domain.convertedMemberId } : {}),
  };
}

/** Maps SQL aggregate KPI row into numeric InquiryStatsWire payload. */
export function toInquiryStatsWire(row: RawInquiryStatsRow): InquiryStatsWire {
  return {
    total: Number(row.total ?? 0),
    new: Number(row.new_count ?? 0),
    followUp: Number(row.follow_up_count ?? 0),
    converted: Number(row.converted_count ?? 0),
    lost: Number(row.lost_count ?? 0),
  };
}

/** Maps raw membership_plans SQL row into minor-unit InquiryPlanSnapshotWire (Rule 109). */
export function toPlanSnapshotWire(row: RawMembershipPlanRow): InquiryPlanSnapshotWire {
  const customMinor =
    row.price_custom_minor !== null ? Math.trunc(Number(row.price_custom_minor)) : undefined;
  return {
    id: row.id,
    name: row.name,
    price1Month: Math.trunc(Number(row.price_1_month_minor ?? 0)),
    price3Month: Math.trunc(Number(row.price_3_month_minor ?? 0)),
    price6Month: Math.trunc(Number(row.price_6_month_minor ?? 0)),
    price12Month: Math.trunc(Number(row.price_12_month_minor ?? 0)),
    ...(customMinor !== undefined && customMinor > 0 ? { priceCustom: customMinor } : {}),
    currency: row.currency,
  };
}
