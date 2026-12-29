import { callGeminiWithSearch, clean } from "../lib/shared.js";
export async function handleIdeas(ctx) {
  const brief = clean(ctx.task?.userGoal || ctx.message, 6000);
  const prompt = [
    "You are NexaGPT live niche and creator-trend research strategist. Use Google Search grounding for current trends.",
    "User request: " + brief,
    "Give 8-10 realistic online income opportunities. Cover service selling/freelancing, digital products, content creation, affiliate/referral models, remote work and small online businesses where relevant. For each: buyer/customer, exact offer, first steps, skills/tools, startup cost band, estimated time-to-first-customer (not a promise), Nigeria payment/provider constraints, competition and scam risks.",
    "Rank by low startup cost, phone-first feasibility, speed of validating a paying customer and evidence of demand. Never promise earnings, customers, passive income or viral growth. Clearly distinguish sourced figures from estimates.",
    "Separate currently gaining trends, evergreen niches and speculative ideas. Include dates and source-backed demand signals where available.",
    "Prioritize Nigeria and Africa while noting global opportunities separately. Do not assume a global trend is popular locally.",
    "Compare saturation, originality, cost and suitability for a beginner using a phone.",
    "Recommend three experiments and a 7-day validation plan using retention, saves, shares and comments.",
    "Never invent views, statistics, earnings or guaranteed virality. Distinguish evidence from inference. Include useful source URLs."
  ].join("\n");
  const result = await callGeminiWithSearch(prompt, { maxOutputTokens: 6500, task: "research" });
  return { status: result.liveSearchUnavailable ? "research_fallback_no_live_sources" : "live_niche_research_complete", reply: result.text, sources: result.sources.slice(0, 15), liveSearchUnavailable: Boolean(result.liveSearchUnavailable), notice: result.liveSearchUnavailable ? "Live Google Search was unavailable. This is general guidance from the backup AI, not verified live trend research." : "", images: [] };
}