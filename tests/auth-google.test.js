import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = readFileSync(new URL("../script.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");

test("authentication dialog exposes a real Google sign-in control", () => {
  assert.match(html, /id="googleAuthButton"/);
  assert.match(html, /Continue with Google/);
  assert.match(script, /authClient\(\)\.signIn\.social\(/);
  assert.match(script, /provider:\s*"google"/);
  assert.match(script, /callbackURL:\s*window\.location\.origin/);
  assert.match(script, /Google sign-in is unavailable/);
  assert.match(css, /\.auth-google/);
});

test("email verification hides social sign-in until verification is complete", () => {
  assert.match(script, /function showVerificationStep[\s\S]*?\$\("#authSocial"\)\.hidden = true/);
  assert.match(script, /function showAuth[\s\S]*?\$\("#authSocial"\)\.hidden = false/);
});
