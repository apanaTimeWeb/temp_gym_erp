// RESPONSIBILITY: Contract tests verifying route paths, 401 actor checks, and Gate 9 mock catalog (Rule 101).
// FLOW: Isolated harness -> QueryController & CommandController -> verifies auth and path metadata.

import 'reflect-metadata';

import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminReleaseNotesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-command.controller';
import { SuperadminReleaseNotesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-query.controller';
import { SuperadminReleaseNoteUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-exceptions/superadmin-release-notes.exceptions';
import { RELEASE_NOTES_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/fixtures/superadmin-release-notes-mock-scenarios';
import { createReleaseNotesTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/harness/release-notes.harness';
import { RELEASE_NOTES_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/harness/release-notes.seed';

import type { ExecutionContext } from '@nestjs/common';

describe('SuperadminReleaseNotes contract', () => {
  it('exposes exact controller prefix and enforces 401 when actor is absent', async () => {
    expect(Reflect.getMetadata('path', SuperadminReleaseNotesQueryController)).toBe(
      'superadmin/release-notes',
    );
    expect(
      Reflect.getMetadata('path', SuperadminReleaseNotesCommandController.prototype.deleteNote),
    ).toBe(':id');

    const ref = await createReleaseNotesTestHarness({ readRepo: {}, writeRepo: {} });
    await expect(
      ref.get(SuperadminReleaseNotesQueryController).getOverview(undefined),
    ).rejects.toThrow(SuperadminReleaseNoteUnauthenticatedException);
    await expect(
      ref
        .get(SuperadminReleaseNotesCommandController)
        .deleteNote(
          undefined,
          RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID,
          undefined,
          undefined,
          {} as never,
        ),
    ).rejects.toThrow(SuperadminReleaseNoteUnauthenticatedException);
  });

  it('publishes all 8 canonical Gate 9 mock scenarios', () => {
    expect(Object.keys(RELEASE_NOTES_MOCK_SCENARIOS).sort()).toEqual([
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

  it('wraps GET /release-notes in canonical ApiSuccess and emits PII-free markdown on ?format=rag', async () => {
    const sample = RELEASE_NOTES_MOCK_SCENARIOS.ACTIVE.body.data;
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminReleaseNotesQueryController.prototype.getOverview,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.data).toEqual(sample);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminReleaseNotesQueryController.prototype.getOverview,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(String(ragOutput)).not.toContain('ownerEmail');
    expect(String(ragOutput)).not.toContain('phone');
  });
});
