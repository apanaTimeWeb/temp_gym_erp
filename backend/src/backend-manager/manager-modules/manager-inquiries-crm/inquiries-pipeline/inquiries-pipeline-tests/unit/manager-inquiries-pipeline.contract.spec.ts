// RESPONSIBILITY: Contract verification for 8-state mock catalog, RAG PII masking, minor-unit fidelity, and event naming (Rules 50, 101, 109, 117).
// FLOW: Jest -> pure contract assertions over mappers, domain helpers, and fixtures.

import { EVENT_NAME_PATTERN } from '@/core/event-registry.constants';

import { MANAGER_INQUIRIES_PIPELINE_EVENTS } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline-events.constants';
import { InquiryBillingCycle } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import {
  calculateSubscriptionExpiryDate,
  isValidInquiryCivilDate,
  resolvePlanCyclePriceMinor,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-domain/manager-inquiries-pipeline.domain';
import {
  mapInquiriesListToRag,
  mapInquiryStatsToRag,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-mappers/manager-inquiries-pipeline-rag.mapper';
import {
  toInquiryWire,
  toPlanSnapshotWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-mappers/manager-inquiries-pipeline.mapper';
import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';
import { INQUIRY_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-tests/fixtures/manager-inquiries-pipeline-mock-scenarios';

describe('ManagerInquiriesPipeline Contracts', () => {
  it('exposes all 8 standard mock scenario keys', () => {
    expect(Object.keys(INQUIRY_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('uses strict 3-part SCREAMING_SNAKE_CASE event names (Rule 50)', () => {
    for (const evt of Object.values(MANAGER_INQUIRIES_PIPELINE_EVENTS)) {
      expect(EVENT_NAME_PATTERN.test(evt)).toBe(true);
    }
  });

  it('preserves realistic integer minor units without 100x distortion (Rule 109)', () => {
    const planRow = {
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      name: 'Gold Plan',
      price_minor: 300000,
      price_1_month_minor: 300000,
      price_3_month_minor: 810000,
      price_6_month_minor: 1500000,
      price_12_month_minor: 2800000,
      price_custom_minor: 45000,
      currency: 'INR',
    };
    const wire = toPlanSnapshotWire(planRow);
    expect(wire.price1Month).toBe(300000);
    expect(wire.priceCustom).toBe(45000);
    expect(resolvePlanCyclePriceMinor(planRow, InquiryBillingCycle.THREE_MONTHS)).toBe(810000);
  });

  it('clamps month-end dates deterministically without timezone drift (Rule 71)', () => {
    expect(calculateSubscriptionExpiryDate('2026-01-31', InquiryBillingCycle.ONE_MONTH)).toBe('2026-02-28');
    expect(calculateSubscriptionExpiryDate('2026-12-01', InquiryBillingCycle.CUSTOM, 15)).toBe('2026-12-16');
  });

  it('masks lead phone numbers in RAG Markdown projections (Rule 117)', () => {
    const md = mapInquiriesListToRag({
      total: 1,
      inquiries: [
        {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Rahul Sharma',
          phone: '+919876543210',
          interest: 'CrossFit',
          status: InquiryStatus.NEW,
          createdAt: '2026-12-20T10:00:00.000Z',
        },
      ],
    });
    expect(md).not.toContain('+919876543210');
    expect(md).toContain('+9****3210');
    expect(mapInquiryStatsToRag({ total: 10, new: 4, followUp: 3, converted: 2, lost: 1 })).toContain('- Total: 10');
  });

  it('validates civil dates strictly and guards invalid Date objects in wire mapping', () => {
    expect(isValidInquiryCivilDate('2026-02-28')).toBe(true);
    expect(isValidInquiryCivilDate('2024-02-29')).toBe(true);
    expect(isValidInquiryCivilDate('2026-02-31')).toBe(false);
    expect(isValidInquiryCivilDate('2026-13-01')).toBe(false);

    const invalidDate = new Date('invalid');
    const wire = toInquiryWire({
      id: '22222222-2222-4222-8222-222222222222',
      gymId: '11111111-1111-4111-8111-111111111111',
      branchId: '33333333-3333-4333-8333-333333333333',
      planId: null,
      convertedMemberId: null,
      fullName: 'Rahul Sharma',
      phone: '+919876543210',
      email: null,
      interest: 'CrossFit',
      source: null,
      notes: null,
      followUpDate: null,
      followUpLogs: [],
      status: InquiryStatus.NEW,
      createdAt: invalidDate,
      updatedAt: invalidDate,
    });
    expect(wire.createdAt).toBe('');
  });
});
