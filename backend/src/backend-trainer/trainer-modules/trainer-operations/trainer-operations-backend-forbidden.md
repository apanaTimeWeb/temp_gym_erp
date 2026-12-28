# Trainer Operations — Domain Forbidden Directives

1. **Never place business code in `trainer-operations/` root.** (Rule 0A.2 Domain Quarantine)
2. **Never create `trainer-operations/common/`, `shared/`, or `utils/` folders.** (Rule 0A.2 #3 Strict WET)
3. **Never import across sibling operations sub-modules.** (Rule 0A.2 #4)
4. **Never duplicate existing entities/migrations (`trainer_availability`, `trainer_leave_requests`).** (Rule 39A)
5. **Never hard-delete operational records or bypass tenant `gym_id` filters.** (Rule 0G, 29)
