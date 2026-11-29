import { requireUser } from "../_auth.js";
import { clean, send } from "../_shared.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { success: false, error: "Use POST." });
  }
  try {
    const user = await requireUser(req);
    const secret = process.env.PAYSTACK_SECRET_KEY;
    const amount = Number(process.env.PREMIUM_PRICE_KOBO);
    if (!secret || !Number.isSafeInteger(amount) || amount < 100) {
      return send(res, 503, { success: false, error: "Premium checkout is not configured yet. Add PAYSTACK_SECRET_KEY and PREMIUM_PRICE_KOBO in Vercel before accepting payments." });
    }
    if (!user.email) return send(res, 400, { success: false, error: "Your signed-in account does not include an email address for checkout." });
    const origin = process.env.APP_URL || (req.headers.origin || "");
    if (!/^https:\/\//i.test(origin)) return send(res, 503, { success: false, error: "Set APP_URL to your verified HTTPS NexaGPT domain." });
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: "Bearer " + secret, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        amount,
        currency: "NGN",
        callback_url: origin.replace(/\/$/, "") + "/?billing=verify",
        metadata: { user_id: user.id, product: "NexaGPT Premium", plan: "premium" }
      }),
      signal: AbortSignal.timeout(20000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.status || !data.data?.authorization_url || !data.data?.reference) {
      return send(res, 502, { success: false, error: data.message || "Paystack could not initialize checkout." });
    }
    return send(res, 200, { success: true, authorizationUrl: data.data.authorization_url, reference: data.data.reference });
  } catch (error) {
    console.error("NexaGPT billing initialize:", error);
    return send(res, error.status || 500, { success: false, error: error.message || "Could not start checkout." });
  }
}
