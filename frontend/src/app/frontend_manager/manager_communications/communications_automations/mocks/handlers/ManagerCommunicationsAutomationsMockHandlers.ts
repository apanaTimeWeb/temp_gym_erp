// RESPONSIBILITY: Defines deterministic module-local MSW handlers with canonical ApiResponse<T> envelopes and zero cross-module imports.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_automations/config/manager_communications_communications_automations.url_config';
import { MOCK_AUTOMATIONS } from '@/app/frontend_manager/manager_communications/communications_automations/mocks/fixtures/ManagerCommunicationsAutomationsMockData';
import type { CommAutomation } from '@/app/frontend_manager/manager_communications/communications_automations/types/manager_communications_communications_automations.types';

let mockAutomations: CommAutomation[] = [...MOCK_AUTOMATIONS];

/** Returns an MSW wildcard path pattern preserving `:id` route parameters across any test origin. */
export function buildAutomationsMockApiUrl(endpoint: string): string {
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `*${normalized}`;
}

export function resetManagerCommunicationsAutomationsMockState(): void {
  mockAutomations = [...MOCK_AUTOMATIONS];
}

/** Automation-only handlers: list and update. Campaign sending/history remain in their owning leaves. */
export const managerCommunicationsHandlers = [
  http.get(buildAutomationsMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS), () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Automations fetched',
      data: mockAutomations,
    })),
  http.patch(buildAutomationsMockApiUrl(`${MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS}/:id`), async ({ request, params }) => {
    const payload = (await request.json()) as Partial<CommAutomation>;
    const id = String(params.id ?? '');
    const index = mockAutomations.findIndex((item) => item.id === id);
    if (index < 0) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.NOT_FOUND,
          error: 'NOT_FOUND',
          errorCode: 'COMM.AUTOMATION.NOT_FOUND',
          message: 'Automation not found',
          data: null,
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const updated = { ...mockAutomations[index], ...payload, id } as CommAutomation;
    mockAutomations = mockAutomations.map((item) => (item.id === updated.id ? updated : item));
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Automation updated',
      data: updated,
    });
  }),
];
