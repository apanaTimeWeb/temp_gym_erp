# AI_REPAIR_SCOPE — landing-booking

- **Role:** `public`
- **Domain:** `public-landing`
- **Sub-Module:** `landing-booking`
- **Database Target:** `MASTER_DB` (`public_bookings`)
- **Editable Boundary:** Strictly files inside `backend/src/backend-public/public-modules/public-landing/landing-booking/`.
- **Forbidden Touches:** Sibling sub-modules (`landing-contact`, `landing-experience`), `src/core/` without RFC, other role containers.
- **External Dependency Budget:** `6 / 7` (`contracts/required-core-contracts.json`).
- **Verification Command:** `npm test -- landing-booking --runInBand`
