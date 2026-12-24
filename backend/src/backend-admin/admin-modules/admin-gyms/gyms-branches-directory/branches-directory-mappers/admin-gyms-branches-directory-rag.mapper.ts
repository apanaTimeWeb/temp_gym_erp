// RESPONSIBILITY: Formats Branch list and detail payloads as token-efficient PII-masked markdown for ?format=rag (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8 (zero global helper coupling).

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { AdminGymsBranchesDirectoryResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-response.dto';

function formatBranchLine(branch: AdminGymsBranchesDirectoryResponseDto): string {
  const contactParts: string[] = [];
  if (branch.contactPhone) contactParts.push(`phone=${maskPhone(branch.contactPhone)}`);
  if (branch.contactEmail) contactParts.push(`email=${maskEmail(branch.contactEmail)}`);
  const contactSuffix = contactParts.length > 0 ? ` | ${contactParts.join(', ')}` : '';
  return [
    `- **${branch.name}** (${branch.status}) — ${branch.location || 'Unspecified'}`,
    `  - Code: ${branch.branchCode ?? '—'} | Occupancy: ${branch.currentOccupancy}/${branch.maxCapacity ?? '—'}`,
    `  - Net Revenue: ${branch.revenue} ${branch.currency} (minor) | Expenses: ${branch.expenses} ${branch.currency} (minor)`,
    `  - Members: ${branch.studentsCount} | Staff: ${branch.staffCount}${contactSuffix}`,
  ].join('\n');
}

/**
 * Projects a branch list response into compact RAG markdown with mandatory PII masking (Rule 117).
 *
 * @param branches - Serialized branch DTO array returned by QueryController.
 * @returns Token-optimized markdown bullet list safe for LLM context windows.
 */
export function mapBranchListToRag(
  branches: readonly AdminGymsBranchesDirectoryResponseDto[],
): string {
  if (branches.length === 0) {
    return '# Branches Directory\n\nNo matching branches found.';
  }
  return `# Branches Directory (${branches.length})\n\n${branches.map(formatBranchLine).join('\n')}`;
}

/**
 * Projects a single branch detail response (including drawer counts) into RAG markdown with PII masking (Rule 117).
 *
 * @param branch - Serialized branch detail DTO returned by QueryController.
 * @returns Token-optimized markdown summary safe for LLM context windows.
 */
export function mapBranchDetailToRag(branch: AdminGymsBranchesDirectoryResponseDto): string {
  const sections = [
    '# Branch Detail',
    formatBranchLine(branch),
    `- Revenue items returned: ${branch.revenueItems?.length ?? 0}`,
    `- Expense items returned: ${branch.expenseItems?.length ?? 0}`,
    `- Staff rows returned: ${branch.staffList?.length ?? 0}`,
    `- Member rows returned: ${branch.studentList?.length ?? 0}`,
  ];
  return sections.join('\n');
}
