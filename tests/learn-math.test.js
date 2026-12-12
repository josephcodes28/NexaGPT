import test from "node:test";
import assert from "node:assert/strict";
import { solveSimpleLinearEquation } from "../engines/learn.js";

test("solves a linear equation with fractions and verifies both sides", () => {
  const result = solveSimpleLinearEquation("(x + 2)/3 = (2x - 1)/4 + 1");
  assert.ok(result);
  assert.equal(result.x, "-1/2");
  assert.equal(result.leftCheck, "1/2");
  assert.equal(result.rightCheck, "1/2");
});

test("solves equations with variables on both sides", () => {
  const result = solveSimpleLinearEquation("5(2x - 3) = 3(x + 4) + 8");
  assert.ok(result);
  assert.equal(result.x, "5");
  assert.equal(result.leftCheck, "35");
  assert.equal(result.rightCheck, "35");
});

test("solves equations with parentheses and checks substitution", () => {
  const result = solveSimpleLinearEquation("3(2x-4)+5=23");
  assert.ok(result);
  assert.equal(result.x, "5");
  assert.equal(result.leftCheck, "23");
  assert.equal(result.rightCheck, "23");
});

test("supports negative answers and decimal coefficients", () => {
  const result = solveSimpleLinearEquation("0.5x + 1 = 0.25x");
  assert.ok(result);
  assert.equal(result.x, "-4");
  assert.equal(result.leftCheck, "-1");
  assert.equal(result.rightCheck, "-1");
});

test("does not claim to solve nonlinear or unsupported equations", () => {
  assert.equal(solveSimpleLinearEquation("x*x = 9"), null);
  assert.equal(solveSimpleLinearEquation("x + 2 = x + 2"), null);
  assert.equal(solveSimpleLinearEquation("this is not an equation"), null);
});
