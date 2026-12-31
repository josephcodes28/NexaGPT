import test from "node:test";
import assert from "node:assert/strict";
import { providerRetryDelay, shouldRetryProviderStatus, withModelTrace } from "../lib/shared.js";

test("provider retries are limited to transient HTTP statuses", () => {
  for (const status of [408, 409, 425, 429, 500, 502, 503, 504]) {
    assert.equal(shouldRetryProviderStatus(status), true, String(status));
  }
  for (const status of [400, 401, 403, 404, 422]) {
    assert.equal(shouldRetryProviderStatus(status), false, String(status));
  }
});

test("provider retry delay respects Retry-After but stays bounded", () => {
  assert.equal(providerRetryDelay("1", 0), 1000);
  assert.equal(providerRetryDelay("30", 0), 2500);
  assert.equal(providerRetryDelay("", 0), 400);
  assert.equal(providerRetryDelay("", 1), 800);
});

test("model trace is request-scoped and starts without a selected model", async () => {
  const first = await withModelTrace(async () => "first");
  const second = await withModelTrace(async () => "second");
  assert.equal(first.value, "first");
  assert.equal(second.value, "second");
  assert.equal(first.trace.selected, null);
  assert.notEqual(first.trace, second.trace);
});
