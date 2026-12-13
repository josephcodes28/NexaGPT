import test from "node:test";
import assert from "node:assert/strict";
import { solveBasicAccelerationProblem, solveBasicForceProblem, solveBasicWorkEnergyProblem, solveBasicSpeedProblem, solveSimpleLinearEquation, countChemicalAtoms, analyzeChemicalEquation, extractChemicalEquation, verifyChemicalEquation } from "../engines/learn.js";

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

test("counts atoms in chemical formulas with grouped atoms", () => {
  assert.deepEqual(countChemicalAtoms("Ca(OH)2"), { Ca: 1, O: 2, H: 2 });
  assert.deepEqual(countChemicalAtoms("Al2(SO4)3"), { Al: 2, S: 3, O: 12 });
});

test("extracts a chemical equation from a natural-language check", () => {
  assert.equal(
    extractChemicalEquation("Please check whether this is balanced: 2H2 + O2 -> 2H2O."),
    "2H2 + O2 -> 2H2O"
  );
});

test("returns atom counts with a chemical equation balance result", () => {
  assert.deepEqual(analyzeChemicalEquation("2H2 + O2 -> 2H2O"), {
    balanced: true,
    left: { H: 4, O: 2 },
    right: { H: 4, O: 2 }
  });
  assert.deepEqual(analyzeChemicalEquation("H2 + O2 -> H2O"), {
    balanced: false,
    left: { H: 2, O: 2 },
    right: { H: 2, O: 1 }
  });
});

test("verifies a balanced chemical equation", () => {
  assert.equal(verifyChemicalEquation("2H2 + O2 -> 2H2O"), true);
  assert.equal(verifyChemicalEquation("4Fe + 3O2 -> 2Fe2O3"), true);
});

test("detects an unbalanced chemical equation", () => {
  assert.equal(verifyChemicalEquation("H2 + O2 -> H2O"), false);
  assert.equal(verifyChemicalEquation("Fe + O2 -> Fe2O3"), false);
});

test("returns unknown for unsupported chemical equation notation", () => {
  assert.equal(verifyChemicalEquation("Na+ + Cl- -> NaCl"), null);
  assert.equal(verifyChemicalEquation("H2 + O2 = H2O"), null);
});

test("solves a speed problem and converts distance and time units", async () => {
  const result = solveBasicSpeedProblem("A car travels 2 km in 10 minutes. Find its speed.");
  assert.ok(result);
  assert.equal(result.distanceMeters, 2000);
  assert.equal(result.timeSeconds, 600);
  assert.equal(result.speedMetersPerSecond, 2000 / 600);
  assert.equal(result.speedKilometersPerHour, 12);
});

test("solves speed using metres and seconds", () => {
  const result = solveBasicSpeedProblem("Distance is 100 m and time is 20 s. Calculate the speed.");
  assert.ok(result);
  assert.equal(result.speedMetersPerSecond, 5);
  assert.equal(result.speedKilometersPerHour, 18);
});

test("does not guess speed when distance or time is ambiguous", () => {
  assert.equal(solveBasicSpeedProblem("Find the speed of a car."), null);
  assert.equal(solveBasicSpeedProblem("A car travels 100 m. Find its speed."), null);
  assert.equal(solveBasicSpeedProblem("A car travels 100 m in 20 s and 2 km in 1 hour. Find speed."), null);
});


test("solves acceleration and converts km/h to m/s", () => {
  const result = solveBasicAccelerationProblem("A car speeds up from 10 m/s to 20 m/s in 5 seconds. Find acceleration.");
  assert.ok(result);
  assert.equal(result.initialVelocity, 10);
  assert.equal(result.finalVelocity, 20);
  assert.equal(result.timeSeconds, 5);
  assert.equal(result.acceleration, 2);
});

test("handles negative acceleration when an object slows down", () => {
  const result = solveBasicAccelerationProblem("A vehicle slows from 72 km/h to 36 km/h in 5 s. Calculate deceleration.");
  assert.ok(result);
  assert.equal(result.initialVelocity, 20);
  assert.equal(result.finalVelocity, 10);
  assert.equal(result.acceleration, -2);
});

test("does not guess acceleration when values are missing or ambiguous", () => {
  assert.equal(solveBasicAccelerationProblem("Find acceleration when velocity changes."), null);
  assert.equal(solveBasicAccelerationProblem("Acceleration from 10 m/s to 20 m/s."), null);
  assert.equal(solveBasicAccelerationProblem("Acceleration from 10 m/s to 20 m/s in 5 s and 2 s."), null);
});


test("solves force using Newton's second law", () => {
  const result = solveBasicForceProblem("Find the force when mass is 5 kg and acceleration is 2 m/s².");
  assert.ok(result);
  assert.equal(result.massKilograms, 5);
  assert.equal(result.acceleration, 2);
  assert.equal(result.force, 10);
});

test("converts grams to kilograms when calculating force", () => {
  const result = solveBasicForceProblem("Calculate force for a mass of 500 g accelerating at 4 m/s^2.");
  assert.ok(result);
  assert.equal(result.massKilograms, 0.5);
  assert.equal(result.force, 2);
});

test("does not guess force when mass or acceleration is missing or ambiguous", () => {
  assert.equal(solveBasicForceProblem("Find the force on an object."), null);
  assert.equal(solveBasicForceProblem("Find force for 5 kg."), null);
  assert.equal(solveBasicForceProblem("Find force for 5 kg and 2 m/s² and 3 m/s²."), null);
});


test("calculates work from force and distance", () => {
  const result = solveBasicWorkEnergyProblem("Find the work done when a force of 10 N moves an object 3 m.");
  assert.ok(result);
  assert.equal(result.kind, "work");
  assert.equal(result.work, 30);
});

test("calculates kinetic energy and converts grams and km/h", () => {
  const result = solveBasicWorkEnergyProblem("Find kinetic energy of a 1000 g object moving at 36 km/h.");
  assert.ok(result);
  assert.equal(result.kind, "kinetic_energy");
  assert.equal(result.massKilograms, 1);
  assert.equal(result.speedMetersPerSecond, 10);
  assert.equal(result.kineticEnergy, 50);
});

test("does not guess work or kinetic energy when values are missing or ambiguous", () => {
  assert.equal(solveBasicWorkEnergyProblem("Find the work done."), null);
  assert.equal(solveBasicWorkEnergyProblem("Find work for 10 N and 3 m and 4 m."), null);
  assert.equal(solveBasicWorkEnergyProblem("Find kinetic energy for 2 kg."), null);
  assert.equal(solveBasicWorkEnergyProblem("Find kinetic energy for 2 kg at 3 m/s and 4 m/s."), null);
});
