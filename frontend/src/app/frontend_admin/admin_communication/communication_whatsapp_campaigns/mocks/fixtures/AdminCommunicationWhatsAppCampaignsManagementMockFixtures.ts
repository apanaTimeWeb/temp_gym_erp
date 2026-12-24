// RESPONSIBILITY: Owns module-local fixture or mock-state data for communication_whatsapp_campaigns; it does not persist production business entities.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_communication/communication_whatsapp_campaigns/mocks/fixtures/AdminCommunicationWhatsAppCampaignsManagementMockFixtures.ts)

import type { AdminCampaignsAudience, AdminCampaignsRecipient, AdminCampaignsTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/types/AdminCommunicationWhatsAppCampaignsManagementTypes';

export const ADMIN_CAMPAIGNS_TEMPLATES: AdminCampaignsTemplate[] = [
  {
    id: '9606ca6a-e462-40eb-a494-8c2455a7bdd8',
    type: 'FEE_REMINDER',
    title: 'Monthly Fee Reminder',
    body: 'Hi {name},\n\nThis is a friendly reminder that your monthly gym fee is due in 3 days. Please make the payment at the reception or via the app to avoid interruption of services.\n\nThank you,\nGymSmart Admin'
  },
  {
    id: 'e5adef53-389c-4f8b-b471-9648178fc9e0',
    type: 'OVERDUE',
    title: 'Payment Overdue',
    body: 'Dear {name},\n\nYour payment for this month is currently overdue. Please clear your dues at the earliest so we can continue your membership without suspension.\n\nRegards,\nGymSmart Admin'
  },
  {
    id: '77cd21cc-3eed-4e56-a96c-7e338862f953',
    type: 'RENEWAL',
    title: 'Renewal Reminder',
    body: 'Hello {name},\n\nYour gym membership is expiring this week. Renew now and get a 10% discount on the annual plan! Contact the front desk for details.\n\nKeep grinding,\nGymSmart Admin'
  },
  {
    id: 'b04093c7-a456-40ce-9be4-62b2a91e807f',
    type: 'CUSTOM',
    title: 'Custom Message',
    body: 'Hi {name},\n\n'
  }
];

export const ADMIN_CAMPAIGNS_AUDIENCES: AdminCampaignsAudience[] = [
  { id: 'a2773a7c-c2e3-4511-b48d-fc9c6bc8b9cc', name: 'Members with Pending Fees', description: 'All active members who have not paid their current month dues.' },
  { id: 'a7aa543a-a411-4f63-b8ef-66588fca765e', name: 'Memberships Expiring This Week', description: 'Members whose active plan ends within the next 7 days.' },
  { id: 'aa600a04-4137-4c26-aaff-1a574c653968', name: 'All Active Members', description: 'Every member currently enrolled across all branches.' }
];

export const ADMIN_CAMPAIGNS_RECIPIENTS_PENDING: AdminCampaignsRecipient[] = [
  { id: 'd46c0c5f-ec06-405c-9319-8d4892a3979d', name: 'John Doe', phone: '••••••3210', branchName: 'Branch A' },
  { id: 'a567b97c-10d9-4016-b0b3-f796363e0129', name: 'Smita Sharma', phone: '••••••3211', branchName: 'Branch B' },
  { id: '5aa73916-b705-4cca-b286-0750c904a055', name: 'Raj Kumar', phone: '••••••3212', branchName: 'Branch A' },
  { id: '8c7fe770-2d76-4488-9851-b740098ae187', name: 'Priya Patel', phone: '••••••3213', branchName: 'Branch C' },
];

export const ADMIN_CAMPAIGNS_RECIPIENTS_EXPIRING: AdminCampaignsRecipient[] = [
  { id: '24104384-0400-4ab9-a0f5-f438dcbc96a4', name: 'Amit Singh', phone: '••••••3214', branchName: 'Branch B' },
  { id: 'dba9adff-a781-424b-99ba-ad77cd114871', name: 'Neha Gupta', phone: '••••••3215', branchName: 'Branch A' },
];
