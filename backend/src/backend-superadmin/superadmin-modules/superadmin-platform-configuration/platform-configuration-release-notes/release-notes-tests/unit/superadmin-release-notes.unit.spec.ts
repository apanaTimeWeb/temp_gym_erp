// RESPONSIBILITY: Unit tests for release-notes domain, CRUD, duplicate version 409, delete null contract, and RAG escaping (Rule 101).
// FLOW: Isolated harness -> Orchestrator / Domain / Mapper -> verifies release-notes invariants.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_RELEASE_NOTES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-constants/superadmin-release-notes.constants';
import { resolvePublishedAt } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-domain/superadmin-release-notes.domain';
import {
  SuperadminReleaseNoteDuplicateVersionException,
  SuperadminReleaseNoteInvalidPayloadException,
  SuperadminReleaseNoteNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-exceptions/superadmin-release-notes.exceptions';
import { mapReleaseNotesOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-mappers/superadmin-release-notes-rag.mapper';
import { SuperadminReleaseNotesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-services/superadmin-release-notes-orchestrator.service';
import { createReleaseNotesTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/harness/release-notes.harness';
import {
  buildReleaseNoteSeed,
  RELEASE_NOTES_SEED_IDS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-tests/harness/release-notes.seed';

describe('SuperadminReleaseNotes unit', () => {
  it('resolves published vs draft timestamps honestly', () => {
    expect(resolvePublishedAt(false, '2026-12-20T00:00:00.000Z')).toBeNull();
    expect(resolvePublishedAt(true, '2026-12-20T00:00:00.000Z')?.toISOString()).toBe(
      '2026-12-20T00:00:00.000Z',
    );
  });

  it('creates a release note, emits outbox/audit without body text, and rejects duplicate/race 23505', async () => {
    const seed = buildReleaseNoteSeed();
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);
    const ref = await createReleaseNotesTestHarness({
      readRepo: {
        existsActiveVersion: jest.fn().mockResolvedValue(false),
        findActiveById: jest.fn().mockResolvedValue(seed),
      },
      writeRepo: {
        createNote: jest.fn().mockResolvedValue(seed.id),
        recordEventAndAudit,
      },
    });
    const orch = ref.get(SuperadminReleaseNotesOrchestratorService);

    const res = await orch.createNote(
      {
        version: 'v2.6.0',
        title: 'Release Notes Launch',
        content: 'INTERNAL_BODY_TEXT',
        isPublished: true,
      },
      '550e8400-e29b-41d4-a716-446655442351',
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(recordEventAndAudit).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ eventName: SUPERADMIN_RELEASE_NOTES_EVENTS.CREATED }),
    );
    expect(JSON.stringify(recordEventAndAudit.mock.calls)).not.toContain('INTERNAL_BODY_TEXT');

    const dupRef = await createReleaseNotesTestHarness({
      readRepo: { existsActiveVersion: jest.fn().mockResolvedValue(true) },
      writeRepo: {},
    });
    await expect(
      dupRef
        .get(SuperadminReleaseNotesOrchestratorService)
        .createNote(
          { version: 'v2.6.0', title: 'Dup', content: 'Dup content' },
          '550e8400-e29b-41d4-a716-446655442352',
        ),
    ).rejects.toThrow(SuperadminReleaseNoteDuplicateVersionException);

    const raceRef = await createReleaseNotesTestHarness({
      readRepo: { existsActiveVersion: jest.fn().mockResolvedValue(false) },
      writeRepo: { createNote: jest.fn().mockRejectedValue({ code: '23505' }) },
    });
    await expect(
      raceRef
        .get(SuperadminReleaseNotesOrchestratorService)
        .createNote(
          { version: 'v2.6.0', title: 'Race', content: 'Race content' },
          '550e8400-e29b-41d4-a716-446655442353',
        ),
    ).rejects.toThrow(SuperadminReleaseNoteDuplicateVersionException);
  });

  it('returns 404 on missing update/delete and returns data: null on delete', async () => {
    const missRef = await createReleaseNotesTestHarness({
      readRepo: { existsActiveVersion: jest.fn().mockResolvedValue(false) },
      writeRepo: { lockActiveById: jest.fn().mockResolvedValue(null) },
    });
    await expect(
      missRef
        .get(SuperadminReleaseNotesOrchestratorService)
        .updateNote(
          RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID,
          { title: 'Updated' },
          '550e8400-e29b-41d4-a716-446655442354',
        ),
    ).rejects.toThrow(SuperadminReleaseNoteNotFoundException);

    const softDeleteNote = jest.fn().mockResolvedValue(undefined);
    const delRef = await createReleaseNotesTestHarness({
      readRepo: {},
      writeRepo: {
        lockActiveById: jest.fn().mockResolvedValue({
          id: RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID,
          version: 'v2.6.0',
          title: 'Launch',
          body: 'Body',
          published_at: new Date(),
        }),
        softDeleteNote,
        recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
      },
    });
    const delRes = await delRef
      .get(SuperadminReleaseNotesOrchestratorService)
      .deleteNote(RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID, '550e8400-e29b-41d4-a716-446655442355');
    expect(delRes.body.data).toBeNull();
    expect(softDeleteNote).toHaveBeenCalledTimes(1);
  });

  it('escapes pipes and newlines in RAG markdown output', () => {
    const md = mapReleaseNotesOverviewToRag({
      flags: [],
      notes: [
        {
          id: 'n1',
          version: 'v2.6|beta',
          title: 'Big\nRelease',
          content: 'body',
          date: '2026-12-23T00:00:00.000Z',
          isPublished: true,
        },
      ],
    });
    expect(md).toContain('v2.6\\|beta');
    expect(md).toContain('Big Release');
  });

  it('BUG-0350: rejects empty PATCH and blank/whitespace create/update payloads', async () => {
    const ref = await createReleaseNotesTestHarness({ readRepo: {}, writeRepo: {} });
    const orch = ref.get(SuperadminReleaseNotesOrchestratorService);

    await expect(
      orch.createNote(
        { version: '   ', title: 'Valid', content: 'Valid' },
        '550e8400-e29b-41d4-a716-446655442356',
      ),
    ).rejects.toThrow(SuperadminReleaseNoteInvalidPayloadException);

    await expect(
      orch.updateNote(
        RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID,
        {},
        '550e8400-e29b-41d4-a716-446655442357',
      ),
    ).rejects.toThrow(SuperadminReleaseNoteInvalidPayloadException);

    await expect(
      orch.updateNote(
        RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID,
        { title: '   ' },
        '550e8400-e29b-41d4-a716-446655442358',
      ),
    ).rejects.toThrow(SuperadminReleaseNoteInvalidPayloadException);
  });
});
