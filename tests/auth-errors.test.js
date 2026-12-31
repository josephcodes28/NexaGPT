import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("account API does not log expected authentication rejections as server errors", () => {
  const source = readFileSync(new URL("../api/account.js", import.meta.url), "utf8");
  assert.match(source, /if \(!Number\.isInteger\(error\?\.status\) \|\| error\.status >= 500\)/);
  assert.match(source, /return send\(res, error\.status \|\| 500/);
});
