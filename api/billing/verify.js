import { requireUser } from "../../lib/auth.js";
import { clean, send } from "../../lib/shared.js";
import { activatePremium } from "../../lib/usage-store.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { success: false, error: "Use POST." });
  }
  try {
    const user = await requireUser(req);
    const reference = clean(req.body?.reference, 120);
    const secret = process.env.PAYSTACK_SECRET_KEY;
    const expectedAmount = Number(process.env.PREMIUM_PRICE_KOBO);
    if (!reference) return send(res, 400, { success: false, error: "Payment reference is required." });
    if (!secret || !Number.isSafeInteger(expectedAmount) || expectedAmount < 100) {
      return send(res, 503, { success: false, error: "Premium payment verification is not configured." });
    }
    const response = await fetch("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference), {
      headers: { Authorization: "Bearer " + secret },
      signal: AbortSignal.timeout(20000)
    });
    const result = await response.json().catch(() => ({}));
    const payment = result.data;
    if (!response.ok || !result.status || payment?.status !== "success") {
      return send(res, 402, { success: false, error: result.message || "Paystack has not confirmed a successful payment." });
    }
    if (payment.currency !== "NGN" || Number(payment.amount) !== expectedAmount) {
      return send(res, 400, { success: false, error: "The verified payment amount or currency does not match the Premium price." });
    }
    if (payment.customer?.email && payment.customer.email.toLowerCase() !== String(user.email || "").toLowerCase()) {
      return send(res, 403, { success: false, error: "This payment was made with a different email address." });
    }
    const account = await activatePremium({
      ownerKey: user.id,
      reference,
      amount: Number(payment.amount),
      currency: payment.currency,
      email: payment.customer?.email || user.email
    });
    return send(res, 200, { success: true, account, message: "Paystack verified your payment and Premium is active for this account." });
  } catch (error) {
    console.error("NexaGPT billing verify:", error);
    return send(res, error.status || 500, { success: false, error: error.message || "Could not verify payment." });
  }
}
