// RESPONSIBILITY: Contract tests verifying UUID parsing, trend edge cases, 8-state mocks, and redacted RAG markdown (Rules 11, 117).
// FLOW: Jest -> pure contract assertions.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  buildComparisonSnapshot,
  parseMemberIdList,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-domain/trainer-coaching-progress-comparison.domain';
import {
  TrainerComparisonInvalidMemberIdsException,
  TrainerComparisonMemberNotAssignedException,
  TrainerComparisonUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-exceptions/trainer-coaching-progress-comparison.exceptions';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-locales/hi/trainer-coaching-progress-comparison-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-locales/hi/trainer-coaching-progress-comparison-messages.json';
import {
  mapComparisonMembersToRag,
  mapComparisonSnapshotsToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-mappers/trainer-coaching-progress-comparison-rag.mapper';
import {
  COMP_ACTIVE_DATA,
  COMP_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-tests/fixtures/trainer-coaching-progress-comparison-mock-scenarios';
import { HARNESS_COMP_MEMBER_A } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-tests/harness/coaching-progress-comparison.seed';

describe('TrainerProgressComparison Contracts', () => {
  it('deduplicates valid UUIDs and drops malformed inputs', () => {
    expect(parseMemberIdList(`${HARNESS_COMP_MEMBER_A}, bad-id, ${HARNESS_COMP_MEMBER_A}`)).toEqual([HARNESS_COMP_MEMBER_A]);
  });

  it('classifies empty, plateau, and declining trends accurately', () => {
    expect(buildComparisonSnapshot(HARNESS_COMP_MEMBER_A, 'A', []).trend).toBe('insufficient');
    expect(
      buildComparisonSnapshot(HARNESS_COMP_MEMBER_A, 'A', [
        { member_id: HARNESS_COMP_MEMBER_A, recorded_date: '2026-01-01', weight_grams: 70000, body_fat_bps: null, measurements_json: {} },
        { member_id: HARNESS_COMP_MEMBER_A, recorded_date: '2026-02-01', weight_grams: 70200, body_fat_bps: null, measurements_json: {} },
      ]).trend,
    ).toBe('plateau');
    expect(
      buildComparisonSnapshot(HARNESS_COMP_MEMBER_A, 'A', [
        { member_id: HARNESS_COMP_MEMBER_A, recorded_date: '2026-01-01', weight_grams: 70000, body_fat_bps: null, measurements_json: {} },
        { member_id: HARNESS_COMP_MEMBER_A, recorded_date: '2026-02-01', weight_grams: 72000, body_fat_bps: null, measurements_json: {} },
      ]).trend,
    ).toBe('declining');
  });

  it('exposes complete canonical 8-state mock catalog and clean RAG markdown', () => {
    expect(Object.keys(COMP_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(COMP_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    const snapMd = mapComparisonSnapshotsToRag(COMP_ACTIVE_DATA);
    expect(snapMd).toContain('**Aarav Sharma**');
    expect(snapMd).not.toContain(COMP_ACTIVE_DATA[0]!.memberId);
    const membersMd = mapComparisonMembersToRag([{ id: 'm-1', name: 'Aarav' }]);
    expect(membersMd).toContain('- Aarav');
    expect(membersMd).not.toContain('m-1');
  });

  it('populates ERROR_CATEGORIES on typed exceptions (Rule 64)', () => {
    expect(new TrainerComparisonUnauthenticatedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.UNAUTHORIZED });
    expect(new TrainerComparisonMemberNotAssignedException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.FORBIDDEN });
    expect(new TrainerComparisonInvalidMemberIdsException().getResponse()).toMatchObject({ error: ERROR_CATEGORIES.VALIDATION_ERROR });
  });

  it('uses Devanagari Hindi script in all co-located HI error and message locales (Rule 107)', () => {
    const devanagari = /[\u0900-\u097F]/;
    for (const value of [...Object.values(hiErrors), ...Object.values(hiMessages)]) {
      expect(devanagari.test(value)).toBe(true);
    }
  });
});
