import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPremiumBuildLocked, isProjectApprovalPending } from "../lib/dispatcher.js";

test("Free users can request concepts but cannot generate a selected website, app or game", () => {
  for (const route of ["website", "app", "game"]) {
    assert.equal(isPremiumBuildLocked({ plan: "free" }, { route, operation: "create" }), false);
    assert.equal(isPremiumBuildLocked({ plan: "free", selection: { kind: route, title: "Chosen design" } }, { route, operation: "build_selected_concept" }), true);
  }
});

test("Free users cannot use project edits or continuation to bypass Premium building", () => {
  for (const route of ["website", "app", "game"]) {
    const ctx = { plan: "free", projectContext: { project: { metadata: { artifactType: route } } } };
    assert.equal(isPremiumBuildLocked(ctx, { route, operation: "edit" }), true);
    assert.equal(isPremiumBuildLocked(ctx, { route, operation: "continue" }), true);
    assert.equal(isPremiumBuildLocked(ctx, { route, operation: "explain" }), false);
  }
});

test("Premium users must review and explicitly approve a selected project before generation", () => {
  for (const route of ["website", "app", "game"]) {
    const ctx = { plan: "premium", selection: { kind: route, approvalStage: "review" } };
    assert.equal(isProjectApprovalPending(ctx, { route }), true);
    assert.equal(isProjectApprovalPending({ ...ctx, selection: { ...ctx.selection, approvalStage: "approved" } }, { route }), false);
  }
});

test("Premium users and non-builder routes are not blocked by Free entitlements", () => {
  assert.equal(isPremiumBuildLocked({ plan: "premium", selection: { kind: "website" } }, { route: "website", operation: "build_selected_concept" }), false);
  assert.equal(isPremiumBuildLocked({ plan: "free", selection: { kind: "website" } }, { route: "chat", operation: "create" }), false);
});

test("the server passes the verified account plan into the dispatcher", () => {
  const brain = readFileSync(new URL("../api/brain.js", import.meta.url), "utf8");
  assert.match(brain, /plan:\s*usage\.plan/);
});

test("the client requests review first and sends a separate explicit approval", () => {
  const script = readFileSync(new URL("../script.js", import.meta.url), "utf8");
  assert.match(script, /approvalStage: "review"/);
  assert.match(script, /approvalStage: "approved"/);
  assert.match(script, /Approve and build/);
});

test("plan descriptions match Free guidance and Premium automatic building", () => {
  const usage = readFileSync(new URL("../lib/usage-store.js", import.meta.url), "utf8");
  assert.match(usage, /Website, app and game concepts and project planning/);
  assert.match(usage, /Step-by-step coding guidance and code examples/);
  assert.match(usage, /Automatic website, app and game building after approval/);
});
