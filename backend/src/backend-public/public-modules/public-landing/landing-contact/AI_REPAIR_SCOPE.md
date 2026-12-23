# AI_REPAIR_SCOPE — landing-contact

- **Role:** `public`
- **Domain:** `public-landing`
- **Sub-Module:** `landing-contact`
- **Database Target:** `MASTER_DB` (`public_contacts`)
- **Editable Boundary:** Strictly files inside `backend/src/backend-public/public-modules/public-landing/landing-contact/`.
- **Forbidden Touches:** Sibling sub-modules (`landing-booking`, `landing-experience`), `src/core/` without RFC, other role containers.
- **External Dependency Budget:** `6 / 7` (`contracts/required-core-contracts.json`).
- **Verification Command:** `npm test -- landing-contact --runInBand`
