import { neon } from "@neondatabase/serverless";

const FREE_MONTHLY_LIMIT = 25;
const PREMIUM_MONTHLY_LIMIT = 1000;
let client;
function sqlClient() {
  if (!process.env.DATABASE_URL) {
    const error = new Error("DATABASE_URL is not configured. Account plans and usage metering need the NexaGPT database.");
    error.status = 503;
    throw error;
  }
  if (!client) client = neon(process.env.DATABASE_URL);
  return client;
}
function monthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}
export function planLimits() {
  return { free: FREE_MONTHLY_LIMIT, premium: PREMIUM_MONTHLY_LIMIT };
}
export async function accountSnapshot(ownerKey) {
  const sql = sqlClient();
  const rows = await sql`
    SELECT
      COALESCE(p.plan, 'free') AS plan,
      COALESCE(p.status, 'active') AS status,
      p.current_period_end,
      COALESCE(u.request_count, 0)::int AS used,
      CASE WHEN COALESCE(p.plan, 'free') = 'premium' AND COALESCE(p.status, 'active') = 'active' AND (p.current_period_end IS NULL OR p.current_period_end > NOW()) THEN ${PREMIUM_MONTHLY_LIMIT} ELSE ${FREE_MONTHLY_LIMIT} END::int AS monthly_limit
    FROM (SELECT ${ownerKey}::text AS owner_key) account
    LEFT JOIN nexagpt_account_plans p ON p.owner_key = account.owner_key
    LEFT JOIN nexagpt_usage_monthly u
      ON u.owner_key = account.owner_key AND u.month_key = ${monthKey()}
    LIMIT 1
  `;
  const row = rows[0] || { plan: "free", status: "active", used: 0, monthly_limit: FREE_MONTHLY_LIMIT };
  const premiumActive = row.plan === "premium" && row.status === "active" && (!row.current_period_end || new Date(row.current_period_end).getTime() > Date.now());
  return {
    plan: premiumActive ? "premium" : "free",
    status: row.status,
    used: Number(row.used || 0),
    limit: Number(row.monthly_limit || FREE_MONTHLY_LIMIT),
    remaining: Math.max(0, Number(row.monthly_limit || FREE_MONTHLY_LIMIT) - Number(row.used || 0)),
    period: monthKey(),
    currentPeriodEnd: row.current_period_end || null,
    plans: {
      free: { monthlyRequests: FREE_MONTHLY_LIMIT, features: ["Normal AI conversations", "Website, app and game concepts and project planning", "Step-by-step coding guidance and code examples", "Debugging help and recommended tools"] },
      premium: { monthlyRequests: PREMIUM_MONTHLY_LIMIT, features: ["Automatic website, app and game building after approval", "Generated project files and available validation", "Expanded project workflows", "Premium account status after verified payment"] }
    }
  };
}
export async function consumeAiRequest(ownerKey) {
  const sql = sqlClient();
  const rows = await sql`
    INSERT INTO nexagpt_usage_monthly (owner_key, month_key, request_count, updated_at)
    SELECT
      ${ownerKey},
      ${monthKey()},
      1,
      NOW()
    WHERE 1 <= CASE
      WHEN (SELECT plan FROM nexagpt_account_plans WHERE owner_key = ${ownerKey} AND status = 'active' AND (current_period_end IS NULL OR current_period_end > NOW())) = 'premium'
      THEN ${PREMIUM_MONTHLY_LIMIT}::int
      ELSE ${FREE_MONTHLY_LIMIT}::int
    END
    ON CONFLICT (owner_key, month_key)
    DO UPDATE SET
      request_count = nexagpt_usage_monthly.request_count + 1,
      updated_at = NOW()
    WHERE nexagpt_usage_monthly.request_count < CASE
      WHEN (SELECT plan FROM nexagpt_account_plans WHERE owner_key = ${ownerKey} AND status = 'active' AND (current_period_end IS NULL OR current_period_end > NOW())) = 'premium'
      THEN ${PREMIUM_MONTHLY_LIMIT}::int
      ELSE ${FREE_MONTHLY_LIMIT}::int
    END
    RETURNING request_count
  `;
  if (!rows.length) {
    const snapshot = await accountSnapshot(ownerKey);
    return { allowed: false, ...snapshot };
  }
  const snapshot = await accountSnapshot(ownerKey);
  return { allowed: true, ...snapshot };
}
export async function activatePremium({ ownerKey, reference, amount, currency = "NGN", email = null }) {
  const sql = sqlClient();
  const inserted = await sql`
    INSERT INTO nexagpt_payment_records
      (owner_key, reference, amount, currency, status, customer_email, created_at, verified_at)
    VALUES
      (${ownerKey}, ${reference}, ${amount}, ${currency}, 'success', ${email}, NOW(), NOW())
    ON CONFLICT (reference) DO NOTHING
    RETURNING reference
  `;
  if (!inserted.length) {
    const existing = await sql`
      SELECT owner_key, status FROM nexagpt_payment_records WHERE reference = ${reference} LIMIT 1
    `;
    if (!existing.length || existing[0].owner_key !== ownerKey || existing[0].status !== "success") {
      const error = new Error("This payment reference is already associated with another account or is not successful.");
      error.status = 409;
      throw error;
    }
    return accountSnapshot(ownerKey);
  }
  await sql`
    INSERT INTO nexagpt_account_plans (owner_key, plan, status, current_period_end, updated_at)
    VALUES (${ownerKey}, 'premium', 'active', NOW() + INTERVAL '30 days', NOW())
    ON CONFLICT (owner_key)
    DO UPDATE SET plan = 'premium', status = 'active',
      current_period_end = NOW() + INTERVAL '30 days', updated_at = NOW()
  `;
  return accountSnapshot(ownerKey);
}
