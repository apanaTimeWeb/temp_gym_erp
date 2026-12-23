// RESPONSIBILITY: Contract tests verifying route paths, 401 actor checks, and Gate 9 mock catalog (Rule 101).
// FLOW: Isolated harness -> QueryController & CommandController -> verifies auth and path metadata.

import 'reflect-metadata';

import { SuperadminReleaseNotesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-command.controller';
import { SuperadminReleaseNotesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-query.controller';
import { SuperadminReleaseNoteUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-exceptions/superadmin-release-notes.exceptions';
import { RELEASE_NOTES_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/fixtures/superadmin-release-notes-mock-scenarios';
import { createReleaseNotesTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/harness/release-notes.harness';
import { RELEASE_NOTES_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/harness/release-notes.seed';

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
});
