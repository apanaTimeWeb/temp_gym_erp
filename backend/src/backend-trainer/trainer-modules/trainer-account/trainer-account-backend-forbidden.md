# Trainer Account — Domain Forbidden Directives

1. **Never place controllers, services, repositories, DTOs, or entities in `trainer-account/` root.** (Rule 0A.2 Domain Quarantine)
2. **Never create `trainer-account/common/`, `shared/`, `utils/`, or `services/` folders.** (Rule 0A.2 #3 Strict WET)
3. **Never import across sibling sub-modules (`account-personal-profile`, `account-security`, `account-notifications`).** (Rule 0A.2 #4)
4. **Never move password-change endpoints out of `account-security` into `account-personal-profile`.** (Rule 0A.1, 38)
5. **Never mix `MASTER_DB` and `TENANT_DB` writes inside a single `UnitOfWork` transaction or declare cross-DB physical FKs.** (Rule 8B, 39B)
