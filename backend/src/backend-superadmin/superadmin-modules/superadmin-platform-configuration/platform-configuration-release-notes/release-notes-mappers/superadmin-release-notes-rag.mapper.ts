// RESPONSIBILITY: Projects release notes overview to escaped PII-free markdown for ?format=rag (Rule 117).
// FLOW: @RagResponse(mapReleaseNotesOverviewToRag) -> ResponseInterceptor -> text/markdown output.

import type { ReleaseNotesOverviewPayload } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-types/superadmin-release-notes.types';

function safeCell(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
}

/** Formats release notes cleanly for AI retrieval without exposing tenant IDs or internal metadata. */
export function mapReleaseNotesOverviewToRag(payload: unknown): string {
  const overview = payload as ReleaseNotesOverviewPayload | undefined;
  const notes = overview?.notes ?? [];
  const lines = ['# Platform Release Notes', '', `Total Notes: ${notes.length}`, ''];
  for (const note of notes) {
    lines.push(
      `- **${safeCell(note.version)}** — ${safeCell(note.title)} | Status: ${note.isPublished ? 'PUBLISHED' : 'DRAFT'} | Date: ${note.date}`,
    );
  }
  return `${lines.join('\n')}\n`;
}
