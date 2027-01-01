// RESPONSIBILITY: Declares internal SQL rows, wire DTO shapes, and command envelopes for trainer notes (Rules 4, 28, 70, 82).
// FLOW: Repositories -> raw rows -> Mapper/Domain -> Wire responses.

import type { HttpStatus } from '@nestjs/common';

/** Raw staff identity row resolved from TENANT_DB.staff. */
export interface RawNotesStaffRow {
  id: string;
}

/** Raw assigned member option row for GET /trainer/trainer_members/notes-members. */
export interface RawNotesMemberOptionRow {
  id: string;
  full_name: string;
  status: string;
}

/** Raw note row from TENANT_DB.trainer_notes. */
export interface RawTrainerNoteItemRow {
  id: string;
  note_text: string;
  created_at: Date | string;
}

/** Wire member selector option matching FE TrainerMembersTrainerNotesMemberOptionSchema. */
export interface TrainerNotesMemberOptionWire {
  id: string;
  name: string;
  status: string;
}

/** Wire selector payload returned inside ApiSuccess.data. */
export interface TrainerNotesSelectorWireData {
  members: TrainerNotesMemberOptionWire[];
}

/** Wire note item matching FE TrainerMembersTrainerNotesNoteSchema. */
export interface TrainerNotesItemWire {
  id: string;
  text: string;
  date: string;
}

/** Wire member-with-notes payload matching FE TrainerMembersTrainerNotesMemberSchema. */
export interface TrainerNotesMemberWireData {
  id: string;
  name: string;
  trainerNotes: TrainerNotesItemWire[];
}

/** Canonical command envelope (Rule 28). */
export interface TrainerNotesCommandEnvelope<TData> {
  success: true;
  message: string;
  data: TData;
  requestId: string;
}

/** Command result carrying HTTP status and replay flag (Rule 103). */
export interface TrainerNotesCommandResult<TData> {
  replayed: boolean;
  statusCode: HttpStatus;
  body: TrainerNotesCommandEnvelope<TData>;
}
