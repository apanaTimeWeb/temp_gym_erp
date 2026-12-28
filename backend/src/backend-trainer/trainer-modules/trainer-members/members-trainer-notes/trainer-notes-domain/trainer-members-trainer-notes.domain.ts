// RESPONSIBILITY: Pure domain model for trainer observation notes with zero ORM imports (Rule 89).
// FLOW: Mapper converts RawTrainerNoteItemRow -> TrainerNoteDomain -> Wire DTO.

/** Pure domain object representing a trainer note item. */
export class TrainerNoteDomain {
  constructor(
    public readonly id: string,
    public readonly text: string,
    public readonly date: string,
  ) {}
}
