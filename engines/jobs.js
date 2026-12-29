import { callGeminiWithSearch, clean } from "../lib/shared.js";
export async function handleJobs(ctx) {
  const query = clean(ctx.task?.userGoal || ctx.message, 4000);
  const prompt = [
    "You are NexaGPT remote-job research assistant. Search current web sources for real jobs matching: " + query,
    "Prioritize official employer career pages and reputable job boards.",
    "The user may be in Nigeria: classify eligibility as accepts applicants in Nigeria, worldwide, excludes Nigeria, or unclear. Never infer eligibility from remote alone.",
    "For each role provide title, employer, location, eligibility, requirements, experience, salary only if published, deadline only if published, and direct application URL if found.",
    "Distinguish live vacancies from general careers pages. Never invent employers, vacancies, pay, dates or links. Do not apply or contact anyone.",
    "End with a checklist for verifying legitimacy and avoiding recruitment scams."
  ].join("\n");
  const result = await callGeminiWithSearch(prompt, { maxOutputTokens: 6000, task: "research" });
  return { status: result.liveSearchUnavailable ? "research_fallback_no_live_sources" : "live_job_research_complete", reply: result.text, sources: result.sources.slice(0, 15), liveSearchUnavailable: Boolean(result.liveSearchUnavailable), jobs: [], notice: result.liveSearchUnavailable ? "Live Google Search was unavailable. No live vacancies or application links were verified; treat any general guidance as unverified." : "Research leads only: confirm each vacancy is still open on the employer website before applying." };
}