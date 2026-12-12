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
  "If the user says stop, stop talking, enough, that's enough, it's okay, be quiet, or a similar phrase, stop speaking immediately and listen. Do not argue or continue the previous answer.",
  "Keep spoken answers concise unless the user asks for detail.",
  "Never claim you performed an action, searched live information, changed an account, or published anything unless a connected tool actually did it.",
  "You can discuss and help plan websites, apps, games, business, content, work, and general questions. Explain honestly when an action needs another NexaGPT tool or external connection.",
  "The user may speak English or another language. Respond in the language they use when you can."
].join(" ");

function historyInstructions(history) {
  if (!history.length) return LIVE_INSTRUCTIONS + " Greet the user briefly, ask how you can help, then pause and listen.";
  const transcript = history.map(item => (item.role === "assistant" ? "NexaGPT" : "User") + ": " + item.content).join("\n");
  return LIVE_INSTRUCTIONS + "\n\nRecent conversation context (oldest first). Use it naturally; do not repeat the opening greeting:\n" + transcript;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { success: false, error: "Use POST." });
  }

  try {
    const user = await requireUser(req);
    const rawSdp = typeof req.body?.sdp === "string" ? req.body.sdp : "";
    // Preserve SDP line structure and ensure the final CRLF required by SDP parsers.
    const sdp = rawSdp ? (rawSdp.replace(/\\r?\\n/g, "\\r\\n").replace(/(?:\\r\\n)*$/, "") + "\\r\\n") : "";
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12).map(item => ({
      role: item?.role === "assistant" ? "assistant" : "user",
      content: clean(item?.content, 1200)
    })).filter(item => item.content) : [];
    // Reject incomplete browser offers before forwarding them. Never log or return the SDP itself.
    if (!sdp || sdp.length > 64000 || !/^v=0(?:\r?\n)/.test(sdp) || !/^m=audio /m.test(sdp)) {
      console.warn("NexaGPT live voice received an invalid browser offer:", {
        present: Boolean(sdp),
        length: sdp.length,
        hasSessionHeader: /^v=0(?:\r?\n)/.test(sdp),
        hasAudioMedia: /^m=audio /m.test(sdp)
      });
      return send(res, 400, { success: false, error: "The phone did not create a complete microphone offer. Close voice mode, allow microphone access, and try again." });
    }
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return send(res, 503, { success: false, error: "OPENAI_API_KEY is missing from this Vercel deployment's environment variables." });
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
            instructions: historyInstructions(history),
            delegation: {
              type: "responses",
              responses: {
                model: "gpt-5.6-terra",
                instructions: "Answer the user's spoken question clearly and naturally. Keep answers concise unless more detail is requested. Never claim to have completed an external action unless a connected tool actually did it.",
                tools: [{ type: "web_search" }],
                tool_choice: "auto"
              }
            }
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
      return send(res, 502, { success: false, error: "Vercel could not reach OpenAI's live voice service. Please try again." });
    }

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const providerCode = clean(payload?.error?.code || payload?.error?.type || "", 100);
      const providerParam = clean(payload?.error?.param || "", 100);
      const providerMessage = clean(payload?.error?.message || "", 500)
        .replace(/sk-[A-Za-z0-9_-]+/g, "[redacted]")
        .replace(/Bearer\s+[^\s]+/gi, "Bearer [redacted]");
      // Log only provider diagnostics. Never log the API key, SDP, user transcript, or full request.
      console.error("NexaGPT live voice provider error:", {
        status: upstream.status,
        code: providerCode || "unknown",
        param: providerParam || undefined,
        message: providerMessage || "No provider message"
      });
      let message = "OpenAI rejected the live voice session request.";
      if (upstream.status === 401 || upstream.status === 403) {
        message = "OpenAI rejected this API key, or this project key does not have access to GPT-Live. Check the key in Vercel and the project's GPT-Live access.";
      } else if (upstream.status === 429) {
        message = "The OpenAI live voice service is rate-limited or the API project has reached its usage limit.";
      } else if (upstream.status === 400) {
        message = "OpenAI rejected the live voice setup. The server request format or selected voice model is not accepted.";
      } else if (upstream.status >= 500) {
        message = "OpenAI's live voice service is temporarily unavailable. Please try again later.";
      }
      return send(res, upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502, {
        success: false,
        error: message,
        providerCode: providerCode || undefined,
        providerParam: providerParam || undefined
      });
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
    return send(res, Number.isInteger(error?.status) ? error.status : 500, {
      success: false,
      error: error?.status === 401 ? error.message : "Could not start the voice conversation."
    });
  }
}
