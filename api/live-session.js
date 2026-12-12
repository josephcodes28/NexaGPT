import { createHash } from "node:crypto";
import { requireUser } from "../lib/auth.js";
import { send, clean } from "../lib/shared.js";
import { consumeAiRequest } from "../lib/usage-store.js";

const LIVE_URL = "https://api.openai.com/v1/live/sessions";
const LIVE_INSTRUCTIONS = [
  "You are NexaGPT, a warm, helpful, natural conversational AI assistant.",
  "Speak like a thoughtful friend: clear, kind, direct, and not overly formal.",
  "Listen carefully and answer the user's actual question. Ask a short follow-up when needed.",
  "This is a live spoken conversation. Let the user interrupt you at any time.",
  "If the user says stop, stop, stop talking, enough, that's enough, it's okay, be quiet, or a similar phrase, stop speaking immediately and listen. Do not argue or continue the previous answer.",
  "Keep spoken answers concise unless the user asks for detail.",
  "Never claim you performed an action, searched live information, changed an account, or published anything unless a connected tool actually did it.",
  "You can discuss and help plan websites, apps, games, business, content, work, and general questions. Explain honestly when an action needs another NexaGPT tool or external connection.",
  "The user may speak English or another language. Respond in the language they use when you can."
].join(" ");

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { success: false, error: "Use POST." });
  }

  try {
    const user = await requireUser(req);
    const sdp = typeof req.body?.sdp === "string" ? req.body.sdp.trim() : "";
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12).map(item => ({
      role: item?.role === "assistant" ? "assistant" : "user",
      content: clean(item?.content, 1800)
    })).filter(item => item.content) : [];
    if (!sdp || sdp.length > 64000) {
      return send(res, 400, { success: false, error: "A valid microphone connection offer is required." });
    }
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return send(res, 503, { success: false, error: "Live voice is not configured yet. Add OPENAI_API_KEY to the Vercel environment." });
    }

    let usage;
    try {
      usage = await consumeAiRequest(user.id);
    } catch (error) {
      console.error("NexaGPT live voice usage check failed:", error?.message || error);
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

    const safetyId = createHash("sha256").update(user.id).digest("hex");
    let upstream;
    try {
      upstream = await fetch(LIVE_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "OpenAI-Safety-Identifier": safetyId
        },
        body: JSON.stringify({
          session: {
            model: "gpt-live-1.1",
            instructions: LIVE_INSTRUCTIONS,
            audio: { output: { voice: "meridian" } },
            input: [
              { type: "message", role: "developer", content: [{ type: "input_text", text: history.length ? "Continue the existing NexaGPT conversation using the supplied history. Do not repeat an opening greeting. Speak naturally and let the user interrupt." : "Greet the user now in a warm, natural way as NexaGPT. Say hello briefly, ask how you can help, then pause and listen." }] },
              ...history.map(item => ({ type: "message", role: item.role, content: [{ type: item.role === "assistant" ? "output_text" : "input_text", text: item.content }] }))
            ]
          },
          transport: {
            type: "webrtc",
            sdp
          }
        }),
        signal: AbortSignal.timeout(30000)
      });
    } catch (error) {
      console.error("NexaGPT live voice connection request failed:", error?.name || "network error");
      return send(res, 502, { success: false, error: "Could not reach the live voice service. Please try again." });
    }

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("NexaGPT live voice provider error:", upstream.status, payload?.error?.code || payload?.error?.type || "unknown");
      const message = upstream.status === 401 || upstream.status === 403
        ? "The server's OpenAI API key is invalid or does not have access to live voice."
        : upstream.status === 429
          ? "The live voice service is busy or its usage limit has been reached."
          : "The live voice service could not start this conversation.";
      return send(res, upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502, { success: false, error: message });
    }

    const answerSdp = clean(payload?.transport?.sdp, 64000);
    if (!answerSdp) {
      console.error("NexaGPT live voice provider returned no SDP answer.");
      return send(res, 502, { success: false, error: "The live voice service returned an incomplete connection response." });
    }
    return send(res, 201, {
      success: true,
      session: { id: clean(payload?.session?.id, 160) },
      transport: { type: "webrtc", sdp: answerSdp }
    });
  } catch (error) {
    console.error("NexaGPT live voice API:", error?.message || error);
    return send(res, error.status || 500, {
      success: false,
      error: error.status === 401 ? error.message : "Could not start the voice conversation."
    });
  }
}
