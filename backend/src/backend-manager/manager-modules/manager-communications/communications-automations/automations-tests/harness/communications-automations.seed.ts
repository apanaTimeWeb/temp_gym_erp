// RESPONSIBILITY: Deterministic offline seed builders for communications-automations unit tests and harness (Gate 8).
// FLOW: Unit tests -> buildSeededAutomations() -> typed CommunicationAutomationEntity rows.

import {
  CommAutomationChannel,
  CommAutomationType,
  CommunicationAutomationEntity,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_AUTOMATION_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_TEMPLATE_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_ACTOR_ID = '77777777-7777-4777-8777-777777777777';

/** Builds deterministic branch-scoped automation rule entities matching frontend fixture semantics. */
export function buildSeededAutomations(): CommunicationAutomationEntity[] {
  const rule = new CommunicationAutomationEntity();
  rule.id = HARNESS_AUTOMATION_ID;
  rule.gymId = HARNESS_GYM_ID;
  rule.branchId = HARNESS_BRANCH_ID;
  rule.triggerEvent = CommAutomationType.BIRTHDAY;
  rule.templateId = HARNESS_TEMPLATE_ID;
  rule.title = 'Birthday Wishes';
  rule.description = 'Automatically send a WhatsApp wish on member birthdays.';
  rule.channel = CommAutomationChannel.WHATSAPP;
  rule.messageTemplate = 'Hi {name}, wishing you a very Happy Birthday!';
  rule.sendTime = '09:00';
  rule.isEnabled = true;
  rule.updatedById = HARNESS_ACTOR_ID;
  rule.createdAt = new Date('2026-12-20T09:00:00.000Z');
  rule.updatedAt = new Date('2026-12-20T09:00:00.000Z');
  rule.deletedAt = null;
  return [rule];
}
