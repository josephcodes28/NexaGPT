import { neon } from "@neondatabase/serverless";
import { requireUser } from "../lib/auth.js";
import { send, clean } from "../lib/shared.js";

let sqlClient;
function db() {
  if (!process.env.DATABASE_URL) {
    const error = new Error("Customer storage is not configured. Run database/businessos-crm.sql in Neon.");
    error.status = 503;
    throw error;
  }
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  return sqlClient;
}

export default async function handler(req, res) {
  if (!["GET", "POST", "DELETE"].includes(req.method)) return send(res, 405, { success: false, error: "Use GET, POST or DELETE." });
  try {
    const user = await requireUser(req);
    const sql = db();
    if (req.method === "GET") {
      const customers = await sql`
        SELECT customer_id, full_name, email, phone, company, customer_type, notes,
               TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS added_date
        FROM nexagpt_business_customers
        WHERE owner_key = ${user.id}
        ORDER BY created_at DESC
        LIMIT 300
      `;
      const counts = await sql`
        SELECT customer_type, COUNT(*)::int AS total
        FROM nexagpt_business_customers
        WHERE owner_key = ${user.id}
        GROUP BY customer_type
      `;
      return send(res, 200, { success: true, customers, counts, recordLimit: 300 });
    }

    if (req.method === "DELETE") {
      const customerId = clean(req.body?.customerId, 80);
      if (!customerId) return send(res, 400, { success: false, error: "Choose a customer record to delete." });
      const deleted = await sql`
        DELETE FROM nexagpt_business_customers
        WHERE customer_id = ${customerId} AND owner_key = ${user.id}
        RETURNING customer_id
      `;
      if (!deleted.length) return send(res, 404, { success: false, error: "That customer record was not found in your account." });
      return send(res, 200, { success: true, deletedCustomerId: deleted[0].customer_id });
    }

    const body = req.body || {};
    const fullName = clean(body.fullName, 160);
    const email = clean(body.email, 254).toLowerCase();
    const phone = clean(body.phone, 40);
    const company = clean(body.company, 160);
    const customerType = body.customerType === "customer" ? "customer" : body.customerType === "lead" ? "lead" : "";
    const notes = clean(body.notes, 1200);
    if (!fullName) return send(res, 400, { success: false, error: "Enter the customer's name." });
    if (!customerType) return send(res, 400, { success: false, error: "Choose lead or customer." });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { success: false, error: "Enter a valid email address." });
    if (!email && !phone) return send(res, 400, { success: false, error: "Add an email address or phone number so you can contact this person." });

    const rows = await sql`
      INSERT INTO nexagpt_business_customers
        (owner_key, full_name, email, phone, company, customer_type, notes)
      VALUES
        (${user.id}, ${fullName}, ${email}, ${phone}, ${company}, ${customerType}, ${notes})
      RETURNING customer_id, full_name, email, phone, company, customer_type, notes,
                TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS added_date
    `;
    return send(res, 201, { success: true, customer: rows[0] });
  } catch (error) {
    console.error("BusinessOS CRM error:", error);
    return send(res, Number.isInteger(error?.status) ? error.status : 500, {
      success: false,
      error: error?.message || "Customer request failed."
    });
  }
}
