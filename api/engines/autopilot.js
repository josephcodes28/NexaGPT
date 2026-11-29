import { callGemini, parseJson, clean } from "../_shared.js";

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

export async function handleAutopilot(ctx) {
  const key = process.env.TAVILY_API_KEY;
  const goal = clean(ctx.message, 3000) || "Find legitimate remote work and online earning opportunities";
  if (!key) {
    return {
      status: "provider_not_connected",
      reply: "Autopilot is available for planning, but live opportunity discovery needs TAVILY_API_KEY in the Vercel production environment. No jobs were searched and no applications were submitted."
    };
  }

  const query = /nigeria|nigerian/i.test(goal)
    ? goal
    : goal + " remote opportunities open to applicants in Nigeria";
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      query: query + " official employer application careers page",
      search_depth: "advanced",
      max_results: 10,
      include_answer: false
    }),
    signal: AbortSignal.timeout(25000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.message || "Autopilot opportunity search failed.");

  const sources = (data.results || []).map((item, index) => ({
    id: index,
    title: clean(item.title, 240),
    url: safeUrl(item.url),
    summary: clean(item.content, 1200),
    source: (() => { try { return new URL(item.url).hostname; } catch { return ""; } })()
  })).filter(item => item.title && item.url);

  if (!sources.length) {
    return { status: "no_results", opportunities: [], reply: "The live search returned no usable opportunities. No applications were submitted." };
  }

  let rankedIds = sources.map(item => item.id);
  let rankingNote = "Search results are shown in source order; AI ranking was unavailable.";
  try {
    const ranking = await callGemini(
      "Rank these real web search results for relevance to the user's requested work. Do not invent employers, requirements, pay, deadlines, country eligibility or links. Use only the supplied IDs. Prefer official employer career pages and listings that explicitly accept applicants in Nigeria. If eligibility is not stated, mark it unknown. Return JSON only: {\"rankedIds\":[0,1],\"reason\":\"short note\"}.\nUser goal: " + goal + "\nSources: " + JSON.stringify(sources),
      { json: true, maxOutputTokens: 1200 }
    );
    const parsed = parseJson(ranking, null);
    if (Array.isArray(parsed?.rankedIds)) {
      const valid = parsed.rankedIds.filter(id => Number.isInteger(id) && sources.some(source => source.id === id));
      if (valid.length) {
        rankedIds = [...new Set(valid)].concat(sources.map(item => item.id).filter(id => !valid.includes(id)));
        rankingNote = clean(parsed.reason, 400) || "Ranked by relevance using the supplied search results.";
      }
    }
  } catch (error) {
    console.warn("Autopilot ranking unavailable:", error?.message || error);
  }

  const opportunities = rankedIds.slice(0, 8).map((id, index) => {
    const source = sources.find(item => item.id === id);
    return { ...source, rank: index + 1, eligibility: /nigeria|worldwide|anywhere|global|africa/i.test(source.summary + " " + source.title) ? "Possible — verify on the employer's application page" : "Not confirmed — check country eligibility before applying" };
  });

  return {
    status: "opportunities_found",
    opportunities,
    reply: "Autopilot found " + opportunities.length + " real search results. " + rankingNote + " These are leads to verify, not confirmed job offers. Check eligibility and the official application page before applying. I have not contacted employers or submitted applications."
  };
}
