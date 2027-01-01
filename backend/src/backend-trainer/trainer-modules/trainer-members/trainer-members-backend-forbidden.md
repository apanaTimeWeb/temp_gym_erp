# Trainer Members — Domain Forbidden Directives

1. **Never place business code in `trainer-members/` root.** (Rule 0A.2 Domain Quarantine)
2. **Never create `trainer-members/common/`, `shared/`, or `utils/` folders.** (Rule 0A.2 #3 Strict WET)
3. **Never import across sibling sub-modules (`members-directory-and-profile`, `members-trainer-notes`).** (Rule 0A.2 #4)
4. **Never duplicate DDL for `TENANT_DB.trainer_notes` or `TENANT_DB.members`.** (Rule 39A)
5. **Never expose unassigned members or `aadhaar_encrypted`/`medical_notes_encrypted` to trainers.** (Rule 35, 53, 83)
