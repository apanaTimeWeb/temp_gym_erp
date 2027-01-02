// RESPONSIBILITY: Maps raw SQL branch summary rows to pure domain models and ResponseDTOs with list-view PII masking (Rules 35, 43, 75, 89, 105, 109).
// FLOW: ReadRepository raw rows -> toDomain() -> QueryService -> toResponseDto(maskPii) -> Controller.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import {
  BRANCH_DIRECTORY_LIMITS,
  BranchStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import {
  mapExpenseDomainToDto,
  mapExpenseRowsToDomain,
  mapRevenueDomainToDto,
  mapRevenueRowsToDomain,
  mapStaffRowsToDomain,
  mapStudentRowsToDomain,
  parseBranchMinorUnits,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-mappers/admin-gyms-branches-directory-breakdown.mapper';

import type { AdminGymsBranchesDirectoryDomain } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-domain/admin-gyms-branches-directory.domain';
import type { AdminGymsBranchesDirectoryResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-response.dto';
import type {
  RawBranchExpenseItemRow,
  RawBranchRevenueItemRow,
  RawBranchStaffItemRow,
  RawBranchStudentItemRow,
  RawBranchSummaryRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory.types';

function buildLocation(city: string | null, state: string | null, address: string | null): string {
  const parts = [city, state].filter((part): part is string => Boolean(part && part.trim()));
  return parts.length > 0 ? parts.join(', ') : (address?.trim() ?? '');
}

/**
 * Translates raw DB summary rows into pure domain aggregates and serializable response DTOs.
 */
export class AdminGymsBranchesDirectoryMapper {
  /** Maps a raw branch summary row plus optional breakdown arrays into a pure domain aggregate. */
  static toDomain(
    row: RawBranchSummaryRow,
    breakdowns?: {
      revenueItems: readonly RawBranchRevenueItemRow[];
      expenseItems: readonly RawBranchExpenseItemRow[];
      staffList: readonly RawBranchStaffItemRow[];
      studentList: readonly RawBranchStudentItemRow[];
    },
  ): AdminGymsBranchesDirectoryDomain {
    const netRevenueMinor =
      parseBranchMinorUnits(row.gross_revenue_minor) - parseBranchMinorUnits(row.refunds_minor);
    return {
      id: row.id,
      name: row.name,
      branchCode: row.code,
      gstNumber: row.gst_number,
      address: row.address,
      city: row.city,
      state: row.state,
      location: buildLocation(row.city, row.state, row.address),
      contactPhone: row.phone,
      contactEmail: row.email,
      openingTime: row.opening_time,
      closingTime: row.closing_time,
      maxCapacity: row.max_capacity,
      currentOccupancy: Number(row.current_occupancy) || 0,
      timezone: row.timezone || BRANCH_DIRECTORY_LIMITS.DEFAULT_TIMEZONE,
      currency: row.currency?.trim().toUpperCase() || BRANCH_DIRECTORY_LIMITS.DEFAULT_CURRENCY,
      status: row.is_active ? BranchStatus.ACTIVE : BranchStatus.INACTIVE,
      isPrimary: row.is_primary,
      revenueMinor: netRevenueMinor,
      expensesMinor: parseBranchMinorUnits(row.expenses_minor),
      studentsCount: Number(row.students_count) || 0,
      staffCount: Number(row.staff_count) || 0,
      ...(breakdowns
        ? {
            revenueItems: mapRevenueRowsToDomain(breakdowns.revenueItems),
            expenseItems: mapExpenseRowsToDomain(breakdowns.expenseItems),
            staffList: mapStaffRowsToDomain(breakdowns.staffList),
            studentList: mapStudentRowsToDomain(breakdowns.studentList),
          }
        : {}),
    };
  }

  /** Serializes a domain aggregate into the API response DTO, masking phone/email in list views (Rule 43). */
  static toResponseDto(
    domain: AdminGymsBranchesDirectoryDomain,
    maskContactPii: boolean,
  ): AdminGymsBranchesDirectoryResponseDto {
    const dto: AdminGymsBranchesDirectoryResponseDto = {
      id: domain.id,
      name: domain.name,
      branchCode: domain.branchCode,
      ...(domain.gstNumber ? { gstNumber: domain.gstNumber } : {}),
      ...(domain.address ? { address: domain.address } : {}),
      ...(domain.city ? { city: domain.city } : {}),
      ...(domain.state ? { state: domain.state } : {}),
      location: domain.location,
      timezone: domain.timezone,
      isPrimary: domain.isPrimary,
      ...(domain.contactPhone
        ? { contactPhone: maskContactPii ? maskPhone(domain.contactPhone) : domain.contactPhone }
        : {}),
      ...(domain.contactEmail
        ? { contactEmail: maskContactPii ? maskEmail(domain.contactEmail) : domain.contactEmail }
        : {}),
      ...(domain.openingTime ? { openingTime: domain.openingTime } : {}),
      ...(domain.closingTime ? { closingTime: domain.closingTime } : {}),
      ...(domain.maxCapacity !== null ? { maxCapacity: domain.maxCapacity } : {}),
      currentOccupancy: domain.currentOccupancy,
      currency: domain.currency,
      status: domain.status,
      revenue: domain.revenueMinor,
      expenses: domain.expensesMinor,
      studentsCount: domain.studentsCount,
      staffCount: domain.staffCount,
    };
    if (domain.revenueItems) dto.revenueItems = mapRevenueDomainToDto(domain.revenueItems);
    if (domain.expenseItems) dto.expenseItems = mapExpenseDomainToDto(domain.expenseItems);
    if (domain.staffList) dto.staffList = [...domain.staffList];
    if (domain.studentList) dto.studentList = [...domain.studentList];
    return dto;
  }
}
