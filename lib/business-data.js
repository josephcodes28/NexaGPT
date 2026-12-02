import { neon } from "@neondatabase/serverless";

let sqlClient;
function db() {
  if (!process.env.DATABASE_URL) throw new Error("Business finance database is not configured.");
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  return sqlClient;
}

export async function loadBusinessFinanceContext(ownerKey) {
  if (typeof ownerKey !== "string" || !ownerKey) throw new TypeError("A signed-in account is required.");
  const sql = db();
  const [records, totals] = await Promise.all([
    sql`
      SELECT entry_type, amount::text AS amount, currency, category, description,
             TO_CHAR(entry_date, 'YYYY-MM-DD') AS entry_date
      FROM nexagpt_business_finance_records
      WHERE owner_key = ${ownerKey}
      ORDER BY entry_date DESC, created_at DESC
      LIMIT 40
    `,
    sql`
      SELECT currency,
        COALESCE(SUM(CASE WHEN entry_type = 'sale' THEN amount ELSE 0 END), 0)::text AS sales,
        COALESCE(SUM(CASE WHEN entry_type = 'expense' THEN amount ELSE 0 END), 0)::text AS expenses,
        COALESCE(SUM(CASE WHEN entry_type = 'sale' THEN amount WHEN entry_type = 'expense' THEN -amount ELSE 0 END), 0)::text AS net_recorded
      FROM nexagpt_business_finance_records
      WHERE owner_key = ${ownerKey}
      GROUP BY currency ORDER BY currency
    `
  ]);
  return { available: true, records, totals };
}
