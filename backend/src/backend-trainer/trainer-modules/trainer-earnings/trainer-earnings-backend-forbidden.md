# Trainer Earnings — Domain Forbidden Directives

1. **Never place business code in `trainer-earnings/` root.** *(Rule 0A.2 Domain Quarantine)*
2. **Never create `trainer-earnings/common/`, `shared/`, or `utils/` folders.** *(Rule 0A.2 #3 Strict WET)*
3. **Never duplicate `admin-finance` DDL (`payrolls`, `salary_advances`, `ledger_entries`).** *(Rule 39A)*
4. **Never use floating-point math for monetary values or leak bank ciphertext.** *(Rule 53, 109)*
