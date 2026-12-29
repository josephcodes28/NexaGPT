import { callGeminiWithSearch, clean } from "../lib/shared.js";

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export async function handleResearch(ctx) {
  const query = clean(ctx.task?.userGoal || ctx.message, 3000);
  const prompt = `You are NexaGPT's live web research analyst. Use Google Search to research the user's question using current online sources. Prioritize official, primary and reputable sources. Clearly distinguish verified facts, estimates and uncertainty. Include exact dates where relevant. Never invent facts, prices, statistics or quotations. Cite source names or URLs in the answer when possible. If sources disagree, explain the disagreement. End with a short list of the most useful sources.\n\nUser's research question:\n${query}`;
  const result = await callGeminiWithSearch(prompt, { maxOutputTokens: 6000, task: "research" });
  const sources = result.sources.slice(0, 12);
  return {
    status: result.liveSearchUnavailable ? "research_fallback_no_live_sources" : "research_complete",
    reply: result.text,
    sources,
    liveSearchUnavailable: Boolean(result.liveSearchUnavailable),
    notice: result.liveSearchUnavailable
      ? "Live Google Search was unavailable. This is general guidance from the backup AI, not verified live research."
      : "",
    images: []
  };
}
