import { callGemini, clean } from "../api/_shared.js";

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export async function handleResearch(ctx) {
  const key = process.env.TAVILY_API_KEY;
  const query = clean(ctx.task?.userGoal || ctx.message, 3000);

  if (!key) {
    return {
      status: "provider_not_connected",
      reply: "I understand that you want current, source-backed research. Live web research is not connected in this deployment yet because its search provider key is missing. I won't invent search results. You can still ask me to explain what I already know or share links/text for me to analyse."
    };
  }

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      query,
      search_depth: "advanced",
      max_results: 8,
      include_answer: false,
      include_raw_content: false,
      include_images: true,
      include_image_descriptions: true
    }),
    signal: AbortSignal.timeout(25000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.message || data?.error || "The live research search failed.");
  }

  const sources = (data.results || []).map((item, index) => ({
    id: index + 1,
    title: clean(item.title, 240),
    url: safeUrl(item.url),
    excerpt: clean(item.content, 1800),
    source: (() => {
      try { return new URL(item.url).hostname; } catch { return ""; }
    })()
  })).filter(item => item.title && item.url && item.excerpt);

  if (!sources.length) {
    return {
      status: "no_results",
      sources: [],
      reply: "The live search did not return usable sources for that question. Try making the topic more specific."
    };
  }

  const imageCandidates = [];
  const addImage = (candidate, sourceUrl = "") => {
    const rawUrl = typeof candidate === "string" ? candidate : candidate?.url;
    const url = safeUrl(rawUrl);
    if (!url || imageCandidates.some(item => item.url === url)) return;
    imageCandidates.push({
      url,
      description: clean(typeof candidate === "object" ? candidate.description || candidate.alt : "", 240),
      sourceUrl: safeUrl(typeof candidate === "object" ? candidate.source_url || candidate.page_url : "") || sourceUrl
    });
  };

  (Array.isArray(data.images) ? data.images : []).forEach(image => addImage(image));
  (data.results || []).forEach(result => {
    const pageUrl = safeUrl(result.url);
    (Array.isArray(result.images) ? result.images : []).forEach(image => addImage(image, pageUrl));
  });
  const images = imageCandidates.slice(0, 12);

  const summaryPrompt = `You are NexaGPT's research analyst. Answer the user's question using ONLY the supplied search result excerpts. Do not invent facts, dates, prices, statistics, quotes, or conclusions. Separate well-supported findings from uncertainty. If sources disagree, say so. Cite claims inline using [1], [2], etc. Do not say a source proves more than its excerpt supports. Mention when a result may need verification on an official source.
The interface may also show real image files returned by the search provider. Do not claim an image depicts a specific model, product, company or person unless its description or linked source supports that identification. If an image is illustrative or its identity is uncertain, say so.
User's research question:
${query}
Search results:
${JSON.stringify(sources.map(({ id, title, url, excerpt }) => ({ id, title, url, excerpt })))}
Available image descriptions:
${JSON.stringify(images.map(({ description, sourceUrl }) => ({ description, sourceUrl })))}
Write a clear, useful answer with a short findings section and any important limitations. Refer to the image gallery when relevant, and distinguish verified product images from illustrative visuals.`;

  const reply = await callGemini(summaryPrompt, { maxOutputTokens: 5000 });
  return {
    status: "research_complete",
    reply,
    sources: sources.map(({ id, title, url, source }) => ({ id, title, url, source })),
    images
  };
}
