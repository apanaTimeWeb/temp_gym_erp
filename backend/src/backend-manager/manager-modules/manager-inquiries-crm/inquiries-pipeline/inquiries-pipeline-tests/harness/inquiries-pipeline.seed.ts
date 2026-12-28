// RESPONSIBILITY: Standalone idempotent seed helper for inquiries-pipeline offline harness tests (Rule 0G-B).
// FLOW: inquiries-pipeline.harness.ts -> seedInquiriesPipelineFixtures() -> deterministic test rows.

import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

import type { InquiryEntity } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

export const HARNESS_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const HARNESS_BRANCH_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const HARNESS_OTHER_BRANCH_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
export const HARNESS_PLAN_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
export const HARNESS_INQUIRY_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

/** Returns deterministic inquiry fixture entities strictly scoped to the harness tenant/branch. */
export function buildSeededInquiries(): InquiryEntity[] {
  const now = new Date('2026-12-20T09:00:00.000Z');
  return [
    {
      id: HARNESS_INQUIRY_ID,
      gymId: HARNESS_GYM_ID,
      branchId: HARNESS_BRANCH_ID,
      planId: null,
      convertedMemberId: null,
      fullName: 'Rahul Sharma',
      phone: '+919876543210',
      email: 'rahul.s@example.com',
      interest: 'Personal Training',
      source: 'Website',
      notes: 'Weight loss coaching inquiry.',
      followUpDate: '2026-12-28',
      followUpLogs: [{ date: '2026-12-21T10:00:00.000Z', note: 'Called once.' }],
      status: InquiryStatus.FOLLOW_UP,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    } as InquiryEntity,
  ];
}
