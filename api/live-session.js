import { requireUser } from "../lib/auth.js";
import { send, clean } from "../lib/shared.js";
import { consumeAiRequest } from "../lib/usage-store.js";

const LIVE_MODEL = "models/gemini-3.8-live";
const TOKEN_URL = "https://generativelanguage.googleapis.com/v1beta/auth_tokens";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { success: false, error: "Use POST." });
  }

  try {
    const user = await requireUser(req);
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return send(res, 503, { success: false, error: "Gemini is not configured. Add GEMINI_API_KEY to the Vercel project." });
    }

    let usage;
    try {
      usage = await consumeAiRequest(user.id);
    } catch (error) {
      console.error("NexaGPT Gemini Live usage check failed:", error?.message || error);
      return send(res, 503, { success: false, error: "NexaGPT account usage storage is not ready." });
    }
    if (!usage.allowed) {
      return send(res, 429, {
        success: false,
        code: "MONTHLY_LIMIT_REACHED",
        error: `You have used all ${usage.limit} AI requests included in your ${usage.plan} plan this month.`,
        account: usage
      });
    }

    const now = Date.now();
    const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();
    const newSessionExpiresAt = new Date(now + 60 * 1000).toISOString();
    let upstream;
    try {
      upstream = await fetch(TOKEN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          uses: 1,
          expireTime: expiresAt,
          newSessionExpireTime: newSessionExpiresAt,
          liveConnectConstraints: {
            model: LIVE_MODEL,
            config: {
              responseModalities: ["AUDIO"],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              sessionResumption: {}
            }
          }
        }),
        signal: AbortSignal.timeout(20000)
      });
    } catch (error) {
      console.error("NexaGPT Gemini Live token request failed:", error?.name || "network error");
      return send(res, 502, { success: false, error: "NexaGPT could not reach Google's Live Voice service. Please try again." });
    }

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok || !payload?.name) {
      const providerMessage = clean(payload?.error?.message || "", 400);
      console.error("NexaGPT Gemini Live token provider error:", {
        status: upstream.status,
        message: providerMessage || "No provider message"
      });
      let message = "Google could not create a Live Voice session.";
      if (upstream.status === 400) message = "Google rejected the Live Voice session settings. Please try again later.";
      else if (upstream.status === 401 || upstream.status === 403) message = "Google rejected the Gemini API key or this key does not have Live API access.";
      else if (upstream.status === 429) message = "Gemini Live is temporarily rate-limited. Please wait and try again.";
      else if (upstream.status >= 500) message = "Google's Live Voice service is temporarily unavailable.";
      return send(res, upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502, {
        success: false,
        error: message
      });
    }

    return send(res, 201, {
      success: true,
      token: payload.name,
      model: LIVE_MODEL,
      expiresAt
    });
  } catch (error) {
    console.error("NexaGPT Gemini Live session:", error?.message || error);
    return send(res, Number.isInteger(error?.status) ? error.status : 500, {
      success: false,
      error: error?.status === 401 ? error.message : "Could not start the voice conversation."
    });
  }
}
