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
  assert.equal(solveSimpleLinearEquation("Solve x+2=5 and 2x=6"), null);
});

test("does not mistake the exponent in a nonlinear equation for a linear equation", () => {
  assert.equal(solveSimpleLinearEquation("Solve x^2 = 4"), null);
});

test("does not extract a numeric fragment from an equation using another variable", () => {
  assert.equal(solveSimpleLinearEquation("Solve y + 2 = 5"), null);
});

test("rejects multiple equations even when the second uses another variable", () => {
  assert.equal(solveSimpleLinearEquation("Solve x = 2 and y = 3"), null);
});

test("still extracts and solves an equation from a natural-language prompt", () => {
  const result = solveSimpleLinearEquation("Please solve 3(2x - 4) + 5 = 23.");
  assert.ok(result);
  assert.equal(result.x, "5");
  assert.equal(result.leftCheck, result.rightCheck);
});

test("solves equations containing division", () => {
  const result = solveSimpleLinearEquation("x / 2 + 3 = 5");
  assert.ok(result);
  assert.equal(result.x, "4");
  assert.equal(result.leftCheck, result.rightCheck);
});

test("solves equations containing decimal coefficients", () => {
  const result = solveSimpleLinearEquation("0.5x = 1.5");
  assert.ok(result);
  assert.equal(result.x, "3");
  assert.equal(result.leftCheck, result.rightCheck);
});
