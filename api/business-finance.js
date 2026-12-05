import { neon } from "@neondatabase/serverless";
import { requireUser } from "../lib/auth.js";
import { send, clean } from "../lib/shared.js";

let sqlClient;
function db() {
  if (!process.env.DATABASE_URL) {
    const error = new Error("Business finance storage is not configured. Run database/businessos-finance.sql in Neon.");
    error.status = 503;
    throw error;
  }
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  return sqlClient;
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export default async function handler(req, res) {
  if (!["GET", "POST", "DELETE"].includes(req.method)) return send(res, 405, { success: false, error: "Use GET, POST or DELETE." });
  try {
    const user = await requireUser(req);
    const sql = db();

    if (req.method === "GET") {
      const records = await sql`
        SELECT record_id, entry_type, amount::text AS amount, currency, category, description,
               TO_CHAR(entry_date, 'YYYY-MM-DD') AS entry_date, created_at
        FROM nexagpt_business_finance_records
        WHERE owner_key = ${user.id}
        ORDER BY entry_date DESC, created_at DESC
        LIMIT 100
      `;
      const totals = await sql`
        SELECT currency,
          COALESCE(SUM(CASE WHEN entry_type = 'sale' THEN amount ELSE 0 END), 0)::text AS sales,
          COALESCE(SUM(CASE WHEN entry_type = 'expense' THEN amount ELSE 0 END), 0)::text AS expenses,
          COALESCE(SUM(CASE WHEN entry_type = 'sale' THEN amount WHEN entry_type = 'expense' THEN -amount ELSE 0 END), 0)::text AS net
        FROM nexagpt_business_finance_records
        WHERE owner_key = ${user.id}
        GROUP BY currency ORDER BY currency
      `;
      return send(res, 200, { success: true, records, totals, recordLimit: 100 });
    }

    if (req.method === "DELETE") {
      const recordId = clean(req.body?.recordId, 80);
      if (!recordId) return send(res, 400, { success: false, error: "Choose a financial record to delete." });
      const deleted = await sql`
        DELETE FROM nexagpt_business_finance_records
        WHERE record_id = ${recordId} AND owner_key = ${user.id}
        RETURNING record_id
      `;
      if (!deleted.length) return send(res, 404, { success: false, error: "That financial record was not found in your account." });
      return send(res, 200, { success: true, deletedRecordId: deleted[0].record_id });
    }

    const body = req.body || {};
    const entryType = body.entryType === "sale" || body.entryType === "expense" ? body.entryType : "";
    const amount = Number(body.amount);
    const currency = clean(body.currency, 8).toUpperCase();
    const category = clean(body.category, 80);
    const description = clean(body.description, 500);
    const entryDate = body.entryDate;
    if (!entryType) return send(res, 400, { success: false, error: "Choose whether this is a sale or an expense." });
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000000) return send(res, 400, { success: false, error: "Enter an amount greater than zero." });
    if (!/^[A-Z]{3,8}$/.test(currency)) return send(res, 400, { success: false, error: "Enter a valid currency code, such as NGN, USD or GBP." });
    if (!category) return send(res, 400, { success: false, error: "Enter a category for this record." });
    if (!validDate(entryDate)) return send(res, 400, { success: false, error: "Choose a valid transaction date." });

    const rows = await sql`
      INSERT INTO nexagpt_business_finance_records
        (owner_key, entry_type, amount, currency, category, description, entry_date)
      VALUES
        (${user.id}, ${entryType}, ${amount.toFixed(2)}, ${currency}, ${category}, ${description}, ${entryDate}::date)
      RETURNING record_id, entry_type, amount::text AS amount, currency, category, description,
                TO_CHAR(entry_date, 'YYYY-MM-DD') AS entry_date, created_at
    `;
    return send(res, 201, { success: true, record: rows[0] });
  } catch (error) {
    console.error("BusinessOS finance error:", error);
    return send(res, Number.isInteger(error?.status) ? error.status : 500, {
      success: false,
      error: error?.message || "Business finance request failed."
    });
  }
}
