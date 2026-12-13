import test from "node:test";
import assert from "node:assert/strict";
import { solveSimpleLinearEquation } from "../engines/learn.js";

test("solves and independently verifies a linear equation with brackets", () => {
  const result = solveSimpleLinearEquation("3(2x-4)+5=23");
  assert.ok(result);
  assert.equal(result.x, "5");
  assert.equal(result.leftCheck, "23");
  assert.equal(result.rightCheck, "23");
});

test("solves equations with variables on both sides", () => {
  const result = solveSimpleLinearEquation("2x + 3 = x + 9");
  assert.ok(result);
  assert.equal(result.x, "6");
  assert.equal(result.leftCheck, result.rightCheck);
});

test("returns null for nonlinear equations it cannot verify", () => {
  assert.equal(solveSimpleLinearEquation("x*x = 9"), null);
});

test("does not guess when a prompt contains multiple equations", () => {
  assert.equal(solveSimpleLinearEquation("Solve x+2=5 and y+1=4"), null);
});
