import test from "node:test";
import assert from "node:assert/strict";
import { detectIntent, normalizeTask, routeFromSavedProject } from "../lib/dispatcher.js";
import { parseBingRssResults } from "../lib/shared.js";

test("understands explicit website, app and game build requests even when AI classification is wrong", () => {
  const examples = [
    ["Build me a professional clothing store website", "website"],
    ["Create a full-stack hotel booking website", "website"],
    ["Make me a banking app for Android", "app"],
    ["Build an app for real-time customer payments", "app"],
    ["Create a 3D racing game people can play", "game"],
    ["Build a mobile game with rewarded ads", "game"]
  ];
  for (const [message, expected] of examples) {
    assert.equal(detectIntent(message), expected, message);
    assert.equal(normalizeTask({ route: "chat" }, message).route, expected, message);
  }
});

test("routes 2D and 3D game requests to the game engine", () => {
  assert.equal(detectIntent("Create a 2D platform game"), "game");
  assert.equal(detectIntent("Build a 3D driving game"), "game");
});

test("distinguishes frontend, backend and full-stack website requests", () => {
  assert.equal(normalizeTask({ route: "website" }, "Build a frontend website with HTML and CSS").websiteType, "frontend");
  assert.equal(normalizeTask({ route: "website" }, "Build a backend website API with database and authentication").websiteType, "backend");
  assert.equal(normalizeTask({ route: "website" }, "Build a full-stack website with frontend and backend").websiteType, "fullstack");
});

test("distinguishes image-to-video and video style transformation", () => {
  assert.equal(detectIntent("Turn this image into a video"), "video");
  assert.equal(normalizeTask({ route: "video" }, "Turn this image into a video").mediaAction, "image_to_video");
  assert.equal(normalizeTask({ route: "video" }, "Edit this video to a 3D style").mediaAction, "video_style_transfer");
});

test("routes varied job-search wording and Autopilot requests separately", () => {
  assert.equal(detectIntent("Find remote jobs that accept applicants in Nigeria"), "jobs");
  assert.equal(detectIntent("Show me jobs I can do from home"), "jobs");
  assert.equal(detectIntent("Search for employment opportunities in Nigeria"), "jobs");
  assert.equal(detectIntent("Are there any vacancies for content creators?"), "jobs");
  assert.equal(detectIntent("Help me apply for a remote position"), "jobs");
  assert.equal(detectIntent("Open my AI Autopilot and rank opportunities"), "autopilot");
});

test("routes BusinessOS requests without confusing business websites", () => {
  assert.equal(detectIntent("Open BusinessOS and help me manage my business"), "business");
  assert.equal(detectIntent("My sales are down and expenses are increasing"), "business");
  assert.equal(detectIntent("Build a restaurant website"), "website");
  assert.equal(detectIntent("Create a business website for my shop"), "website");
});

test("routes sales and expense bookkeeping to BusinessOS", () => {
  assert.equal(detectIntent("Record a sale of 25000 NGN"), "business");
  assert.equal(detectIntent("Add an expense for transport"), "business");
  assert.equal(detectIntent("Show my business finance ledger"), "business");
  assert.equal(detectIntent("Build a business website"), "website");
});

test("routes everyday business growth, promotion and order requests to BusinessOS", () => {
  assert.equal(detectIntent("Help me grow my business"), "business");
  assert.equal(detectIntent("How can I promote my shop and get more customers?"), "business");
  assert.equal(detectIntent("Help me market my products"), "business");
  assert.equal(detectIntent("I need help managing customer orders"), "business");
  assert.equal(detectIntent("Build a website to promote my business"), "website");
  assert.equal(detectIntent("Create an image advertisement for my product"), "image");
});

test("keeps general phone help and ordinary writing in the general assistant", () => {
  assert.equal(detectIntent("Help me fix my Android phone"), "chat");
  assert.equal(detectIntent("Explain how online banking works"), "chat");
  assert.equal(detectIntent("Write a polite message to my customer"), "chat");
});

test("routes explicit web research and current-information requests to research", () => {
  assert.equal(detectIntent("Research the latest Android smartphone technology"), "research");
  assert.equal(detectIntent("Look up current phone prices in Nigeria"), "research");
  assert.equal(detectIntent("Search the web for official information about Android updates"), "research");
  assert.equal(detectIntent("Compare current mobile network data plans"), "research");
  assert.equal(detectIntent("Explain what an Android operating system is"), "chat");
  assert.equal(detectIntent("Find remote jobs in Nigeria"), "jobs");
});

test("routes school subjects and step-by-step learning to the learning engine", () => {
  assert.equal(detectIntent("Solve this maths question step by step"), "learn");
  assert.equal(detectIntent("Balance this chemical equation"), "learn");
  assert.equal(detectIntent("Explain English grammar with examples"), "learn");
  assert.equal(detectIntent("Teach me algebra"), "learn");
  assert.equal(detectIntent("Tell me a funny joke"), "chat");
});


test("routes online income discovery to opportunity research", () => {
  assert.equal(detectIntent("Find ways to make money online"), "ideas");
  assert.equal(detectIntent("Show me online income ideas I can start"), "ideas");
});

test("routes niche discovery and current creator trends to ideas research", () => {
  assert.equal(detectIntent("Find me profitable niches that are going viral now"), "ideas");
  assert.equal(detectIntent("What content niches are trending on TikTok?"), "ideas");
  assert.equal(detectIntent("Give me popular faceless YouTube channel ideas"), "ideas");
});


test("infers project edits and continuation from short follow-up requests", () => {
  assert.equal(normalizeTask({ route: "website" }, "Add online ordering").operation, "edit");
  assert.equal(normalizeTask({ route: "app" }, "Change the home screen and add customer profiles").operation, "edit");
  assert.equal(normalizeTask({ route: "game" }, "Continue the game we were building").operation, "continue");
  assert.equal(normalizeTask({ route: "website" }, "Build a new restaurant website").operation, "create");
});


test("uses saved project type when short edit requests have no explicit project keyword", () => {
  assert.equal(routeFromSavedProject("Add online ordering", { project: { metadata: { artifactType: "website" } } }), "website");
  assert.equal(routeFromSavedProject("Make it mobile friendly", { project: { metadata: { artifactType: "app" } } }), "app");
  assert.equal(routeFromSavedProject("Add three new levels", { project: { metadata: { artifactType: "game" } } }), "game");
  assert.equal(routeFromSavedProject("Explain how the project works", { project: { metadata: { artifactType: "website" } } }), "");
  assert.equal(routeFromSavedProject("Add online ordering", null), "");
});


test("parses live Bing RSS search results and rejects unsafe URLs", () => {
  const xml = `<?xml version="1.0"?><rss><channel><item><title>Remote job vacancy</title><link>https://careers.example.com/jobs/123</link><description>Remote role accepting applicants in Nigeria.</description></item><item><title>Unsafe</title><link>http://127.0.0.1/admin</link><description>Local URL</description></item></channel></rss>`;
  const results = parseBingRssResults(xml);
  assert.equal(results.length, 1);
  assert.equal(results[0].title, "Remote job vacancy");
  assert.equal(results[0].url, "https://careers.example.com/jobs/123");
  assert.match(results[0].snippet, /Nigeria/);
});
