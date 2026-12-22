// RESPONSIBILITY: Pure filtering, sorting, and CSV-injection-safe export helpers for trainer member notes.
import type { TrainerMembersTrainerNotesNote } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesAuxiliaryTypes';

/** Neutralizes spreadsheet formula prefixes and escapes RFC-4180 CSV cells. */
export function sanitizeTrainerNoteCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/** Filters member notes by search query and orders chronologically (`asc` or `desc`). */
export function filterAndSortTrainerNotes(
  notes: readonly TrainerMembersTrainerNotesNote[],
  query: string,
  sortOrder: 'asc' | 'desc',
): TrainerMembersTrainerNotesNote[] {
  const cleanQuery = query.trim().toLowerCase();
  const matched = cleanQuery
    ? notes.filter((n) => n.text.toLowerCase().includes(cleanQuery) || n.date.toLowerCase().includes(cleanQuery))
    : notes;
  return [...matched].sort((a, b) => {
    const cmp = Date.parse(a.date) - Date.parse(b.date);
    return sortOrder === 'asc' ? cmp : -cmp;
  });
}

/** Downloads filtered trainer notes for the active member as an RFC-4180 formula-safe CSV file. */
export function downloadTrainerNotesCsv(
  memberId: string,
  memberName: string,
  notes: readonly TrainerMembersTrainerNotesNote[],
): void {
  if (notes.length === 0) return;
  const header = ['Member ID', 'Member Name', 'Note ID', 'Date', 'Note'];
  const csvRows = [
    header.join(','),
    ...notes.map((n) =>
      [
        sanitizeTrainerNoteCsvCell(memberId),
        sanitizeTrainerNoteCsvCell(memberName),
        sanitizeTrainerNoteCsvCell(n.id),
        sanitizeTrainerNoteCsvCell(n.date),
        sanitizeTrainerNoteCsvCell(n.text),
      ].join(','),
    ),
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${memberId}_trainer_notes.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
