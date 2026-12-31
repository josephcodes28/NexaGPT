import { requireUser } from "../lib/auth.js";
import { send } from "../lib/shared.js";
import { accountSnapshot } from "../lib/usage-store.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, { success: false, error: "Use GET." });
  }
  try {
    const user = await requireUser(req);
    const account = await accountSnapshot(user.id);
    const premiumPriceKobo = Number(process.env.PREMIUM_PRICE_KOBO);
    return send(res, 200, { success: true, account, premiumPriceNgn: Number.isSafeInteger(premiumPriceKobo) && premiumPriceKobo > 0 ? premiumPriceKobo / 100 : null });
  } catch (error) {
    // Missing/expired sessions are expected for protected endpoints; keep them out of error monitoring.
    if (!Number.isInteger(error?.status) || error.status >= 500) {
      console.error("NexaGPT account API:", error);
    }
    return send(res, error.status || 500, { success: false, error: error.message || "Could not load account plan." });
  }
}
