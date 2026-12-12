import { createHmac, timingSafeEqual } from "node:crypto";
import { activatePremium } from "../../lib/usage-store.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).send("Method not allowed");
  }
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return res.status(503).send("Billing is not configured");
  try {
    const raw = req.rawBody ? Buffer.from(req.rawBody) : Buffer.from(JSON.stringify(req.body || {}));
    const supplied = String(req.headers["x-paystack-signature"] || "");
    const expected = createHmac("sha512", secret).update(raw).digest("hex");
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return res.status(401).send("Invalid signature");
    const event = req.body || {};
    if (event.event !== "charge.success") return res.status(200).send("Event ignored");
    const payment = event.data || {};
    const ownerKey = payment.metadata?.user_id;
    const expectedAmount = Number(process.env.PREMIUM_PRICE_KOBO);
    if (!ownerKey || payment.status !== "success" || payment.currency !== "NGN" ||
        !Number.isSafeInteger(expectedAmount) || Number(payment.amount) !== expectedAmount ||
        !payment.reference) return res.status(400).send("Payment data is incomplete or invalid");
    await activatePremium({
      ownerKey: String(ownerKey),
      reference: String(payment.reference),
      amount: Number(payment.amount),
      currency: payment.currency,
      email: payment.customer?.email || null
    });
    return res.status(200).send("Premium payment verified");
  } catch (error) {
    console.error("NexaGPT Paystack webhook:", error);
    return res.status(500).send("Webhook processing failed");
  }
}
