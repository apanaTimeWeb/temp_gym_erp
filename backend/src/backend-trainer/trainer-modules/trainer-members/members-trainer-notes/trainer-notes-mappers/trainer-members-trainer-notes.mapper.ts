// RESPONSIBILITY: Maps raw TENANT_DB note & member rows into pure domain objects and wire DTOs (Rules 70, 71, 89).
// FLOW: Repositories -> Raw rows -> TrainerNotesMapper -> Wire DTOs.

import { TrainerNoteDomain } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-domain/trainer-members-trainer-notes.domain';

import type {
  RawNotesMemberOptionRow,
  RawTrainerNoteItemRow,
  TrainerNotesItemWire,
  TrainerNotesMemberOptionWire,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';

const toIsoUtc = (value: Date | string): string =>
  value instanceof Date ? value.toISOString() : new Date(value).toISOString();

/** Pure mapper isolating SQL rows from domain and wire layers. */
export const TrainerNotesMapper = {
  /** Maps raw trainer_notes row into pure TrainerNoteDomain object. */
  toDomain(row: RawTrainerNoteItemRow): TrainerNoteDomain {
    return new TrainerNoteDomain(row.id, row.note_text, toIsoUtc(row.created_at));
  },

  /** Serializes domain note to FE TrainerMembersTrainerNotesNoteSchema shape. */
  toNoteWire(domain: TrainerNoteDomain): TrainerNotesItemWire {
    return { id: domain.id, text: domain.text, date: domain.date };
  },

  /** Serializes raw assigned member row to selector option wire shape. */
  toMemberOption(row: RawNotesMemberOptionRow): TrainerNotesMemberOptionWire {
    return { id: row.id, name: row.full_name, status: row.status };
  },
};
