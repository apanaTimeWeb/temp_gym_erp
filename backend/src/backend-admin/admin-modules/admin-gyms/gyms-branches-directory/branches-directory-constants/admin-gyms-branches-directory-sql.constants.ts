// RESPONSIBILITY: Holds fan-out-free parameterized LATERAL SQL fragment for branch summary reads (Rules 34, 75, 92, 118).
// FLOW: ReadRepository -> embeds BRANCH_SUMMARY_LATERALS_SQL -> TENANT_DB PostgreSQL execution.

/**
 * Parameterized LATERAL subqueries joined onto `branches b` using `$2::date` (startDate) and `$3::date` (endDate).
 * Verified against authoritative migrations (Rule 92):
 * - payments (PAID, COMPLETED, SETTLED) minus payment_refunds (PROCESSED, DISBURSED) per branch currency & TZ (Rule 118)
 * - expenses (APPROVED only) per branch currency (Rule 118)
 * - members (non-BLACKLISTED), branch_staff+staff (non-TERMINATED), attendance_records (today in branch TZ, open check-ins)
 */
export const BRANCH_SUMMARY_LATERALS_SQL = `
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(p."amount_minor" + p."fee_minor"), 0)::bigint::text AS "gross_revenue_minor"
    FROM "payments" p
    WHERE p."gym_id" = b."gym_id"
      AND p."branch_id" = b."id"
      AND p."deleted_at" IS NULL
      AND p."currency" = b."currency"
      AND p."status" IN (
        'PAID'::public."payments_status_enum",
        'COMPLETED'::public."payments_status_enum",
        'SETTLED'::public."payments_status_enum"
      )
      AND COALESCE(p."paid_at", p."created_at") >= ($2::date)::timestamp AT TIME ZONE b."timezone"
      AND COALESCE(p."paid_at", p."created_at") < (($3::date + 1)::timestamp AT TIME ZONE b."timezone")
  ) rev ON true
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(r."amount_minor"), 0)::bigint::text AS "refunds_minor"
    FROM "payment_refunds" r
    WHERE r."gym_id" = b."gym_id"
      AND r."branch_id" = b."id"
      AND r."deleted_at" IS NULL
      AND r."currency" = b."currency"
      AND r."status" IN (
        'PROCESSED'::public."payment_refunds_status_enum",
        'DISBURSED'::public."payment_refunds_status_enum"
      )
      AND COALESCE(r."processed_at", r."created_at") >= ($2::date)::timestamp AT TIME ZONE b."timezone"
      AND COALESCE(r."processed_at", r."created_at") < (($3::date + 1)::timestamp AT TIME ZONE b."timezone")
  ) ref ON true
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(e."amount_minor"), 0)::bigint::text AS "expenses_minor"
    FROM "expenses" e
    WHERE e."gym_id" = b."gym_id"
      AND e."branch_id" = b."id"
      AND e."deleted_at" IS NULL
      AND e."currency" = b."currency"
      AND e."status" = 'APPROVED'::public."expenses_status_enum"
      AND e."expense_date" BETWEEN $2::date AND $3::date
  ) exp ON true
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS "students_count"
    FROM "members" m
    WHERE m."gym_id" = b."gym_id"
      AND m."branch_id" = b."id"
      AND m."deleted_at" IS NULL
      AND m."status" <> 'BLACKLISTED'::public."members_status_enum"
  ) mem ON true
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT bs."staff_id")::int AS "staff_count"
    FROM "branch_staff" bs
    INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id"
    WHERE bs."gym_id" = b."gym_id"
      AND bs."branch_id" = b."id"
      AND bs."deleted_at" IS NULL
      AND s."deleted_at" IS NULL
      AND s."status" <> 'TERMINATED'::public."staff_status_enum"
  ) stf ON true
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS "current_occupancy"
    FROM "attendance_records" ar
    WHERE ar."gym_id" = b."gym_id"
      AND ar."branch_id" = b."id"
      AND ar."deleted_at" IS NULL
      AND ar."subject_type" = 'MEMBER'::public."attend_subject_type_enum"
      AND ar."status" IN (
        'PRESENT'::public."attend_status_enum",
        'LATE'::public."attend_status_enum"
      )
      AND ar."attendance_date" = (NOW() AT TIME ZONE b."timezone")::date
      AND ar."check_out_at" IS NULL
  ) occ ON true
`;
