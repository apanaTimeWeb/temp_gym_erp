// RESPONSIBILITY: Local RAG Markdown projection for GET /api/v1/trainer/trainer_members/notes-members?format=rag (Rule 117).
// FLOW: ResponseInterceptor detects @RagResponse -> mapNotesSelectorToRag(data) -> text/markdown; charset=utf-8.

import type { TrainerNotesSelectorWireData } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';

/** Formats assigned member selector list as safe Markdown (zero private notes or PII). */
export function mapNotesSelectorToRag(data: TrainerNotesSelectorWireData): string {
  const header = ['# Trainer Notes — Assigned Members', '', `- **Count:** ${data.members.length}`, ''];
  if (data.members.length === 0) {
    return [...header, 'No assigned members available.'].join('\n');
  }
  const lines = data.members.map((m) => `- **${m.name}** (${m.status})`);
  return [...header, ...lines].join('\n');
}
