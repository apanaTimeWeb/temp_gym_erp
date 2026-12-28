# Trainer Coaching — Domain Forbidden Directives

1. **Never place business code in `trainer-coaching/` root.** (Rule 0A.2 Domain Quarantine)
2. **Never create `trainer-coaching/common/`, `shared/`, or `utils/` folders.** (Rule 0A.2 #3 Strict WET)
3. **Never import across sibling coaching sub-modules.** (Rule 0A.2 #4)
4. **Never duplicate DDL owned by `backend-manager` (`exercises`, `workout_plans`, `diet_plans`).** (Rule 39A)
5. **Never hard-delete coaching records or bypass tenant `gym_id` filters.** (Rule 0G, 29)
