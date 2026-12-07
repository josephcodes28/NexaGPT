import test from "node:test";
import assert from "node:assert/strict";
import { detectIntent, normalizeTask } from "../lib/dispatcher.js";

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
