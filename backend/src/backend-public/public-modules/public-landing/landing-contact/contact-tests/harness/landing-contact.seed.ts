// RESPONSIBILITY: Standalone harness seed helper for landing-contact offline tests (Rule 0G-B & Gate 8).
// FLOW: landing-contact.harness.ts -> buildLandingContactHarnessSeed() -> deterministic fixture rows.

import { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';

import type { PublicLandingContactCreateInput } from '@/backend-public/public-modules/public-landing/landing-contact/contact-types/public-landing-contact.types';

/** Deterministic harness seed records (never run against production DBs — Rule 0G-B). */
export function buildLandingContactHarnessSeed(): PublicLandingContactCreateInput[] {
  return [
    {
      name: 'Priya Singh',
      email: 'priya@example.com',
      message: 'Requesting corporate wellness pricing.',
      status: PublicContactStatus.NEW,
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan@example.com',
      message: 'Interested in multi-branch franchise demo.',
      status: PublicContactStatus.REVIEWED,
    },
  ];
}
