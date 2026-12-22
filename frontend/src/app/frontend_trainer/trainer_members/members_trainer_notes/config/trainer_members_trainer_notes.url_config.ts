// RESPONSIBILITY: Canonical navigation and 1:1 owned API endpoint contracts for members_trainer_notes.
// DATA FLOW: Feature routes/URLs -> API/hooks/navigation consumers -> backend /trainer/trainer_members routes.

export const TRAINER_MEMBERS_TRAINER_NOTES_ROUTES = {
  LIST: '/frontend_trainer/trainer_members/members_trainer_notes',
  DIRECTORY: '/frontend_trainer/trainer_members/members_directory_and_profile',
} as const;

export const TRAINER_MEMBERS_TRAINER_NOTES_API = {
  MEMBERS_SELECTOR: '/trainer/trainer_members/notes-members',
  MEMBER: (id: string) => `/trainer/trainer_members/${encodeURIComponent(id)}`,
  NOTES: (id: string) => `/trainer/trainer_members/${encodeURIComponent(id)}/notes`,
  NOTE_ITEM: (memberId: string, noteId: string) =>
    `/trainer/trainer_members/${encodeURIComponent(memberId)}/notes/${encodeURIComponent(noteId)}`,
} as const;
