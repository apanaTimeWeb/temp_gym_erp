// RESPONSIBILITY: Thin row mapper for comparison member options (Rules 56, 82A).
// FLOW: ReadRepository -> mapComparisonMemberToWire -> Controller response.

import type {
  ComparisonMemberWireData,
  RawComparisonMemberRow,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';

/** Maps assigned member row to clean selector option. */
export function mapComparisonMemberToWire(row: RawComparisonMemberRow): ComparisonMemberWireData {
  return { id: row.id, name: row.full_name };
}
