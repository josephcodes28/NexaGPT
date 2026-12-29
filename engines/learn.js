import { callGemini, clean, normalizeHistory } from "../api/_shared.js";


export function solveSimpleLinearEquation(question) {
  const source = String(question || "").replace(/[−–]/g, "-").replace(/[×]/g, "*").replace(/[÷]/g, "/");
  if ((source.match(/=/g) || []).length !== 1) return null;
  const equations = [...source.matchAll(/[0-9xX().+*\/\s-]+=[0-9xX().+*\/\s-]+/g)];
  if (equations.length !== 1) return null;
  const equationMatch = equations[0];
  const rawEquation = equationMatch[0];
  const leadingSpace = rawEquation.match(/^\s*/)?.[0].length || 0;
  const trailingSpace = rawEquation.match(/\s*$/)?.[0].length || 0;
  const equationStart = equationMatch.index + leadingSpace;
  const equationEnd = equationMatch.index + rawEquation.length - trailingSpace;
  const beforeEquation = source[equationStart - 1] || "";
  const afterEquation = source[equationEnd] || "";
  if (beforeEquation && !/[\s:({\[]/.test(beforeEquation)) return null;
  if (afterEquation && !/[\s.,;!?)}\]]/.test(afterEquation)) return null;
  const originalEquation = source.slice(equationStart, equationEnd).trim();
  const parts = originalEquation.split("=");
  if (parts.length !== 2) return null;

  function parse(text) {
    const tokens = text.match(/(?:\d+(?:\.\d*)?|\.\d+)|[xX]|[()+*/-]/g);
    if (!tokens || tokens.join("") !== text.replace(/\s+/g, "")) return null;
    let i = 0;
    const peek = () => tokens[i];
    const take = () => tokens[i++];
    const add = (a,b) => [a[0]+b[0], a[1]+b[1]];
    const mul = (a,b) => {
      if (a[0] !== 0 && b[0] !== 0) throw new Error("nonlinear");
      return [a[0]*b[1]+b[0]*a[1], a[1]*b[1]];
    };
    function factor() {
      if (peek() === "+") { take(); return factor(); }
      if (peek() === "-") { take(); const v=factor(); return [-v[0],-v[1]]; }
      if (peek() === "(") {
        take(); const v=expression(); if (take() !== ")") throw new Error("paren"); return v;
      }
      const t=take();
      if (t === "x" || t === "X") return [1,0];
      if (t && /^\d/.test(t) || t && /^\.\d/.test(t)) return [0,Number(t)];
      throw new Error("factor");
    }
    function term() {
      let v=factor();
      while (peek() === "*" || peek() === "/" || peek() === "(" || peek() === "x" || peek() === "X" || (peek() && (/^\d/.test(peek()) || /^\.\d/.test(peek())))) {
        let op=peek();
        if (op === "*" || op === "/") take(); else op="*";
        const r=factor();
        if (op === "/") {
          if (r[0] !== 0 || r[1] === 0) throw new Error("division");
          v=[v[0]/r[1],v[1]/r[1]];
        } else v=mul(v,r);
      }
      return v;
    }
    function expression() {
      let v=term();
      while (peek() === "+" || peek() === "-") {
        const op=take(), r=term();
        v=add(v, op === "+" ? r : [-r[0],-r[1]]);
      }
      return v;
    }
    const result=expression();
    if (i !== tokens.length || !Number.isFinite(result[0]) || !Number.isFinite(result[1])) throw new Error("parse");
    return result;
  }
  try {
    const left=parse(parts[0]), right=parse(parts[1]);
    if (!left || !right) return null;
    const a=left[0]-right[0], b=right[1]-left[1];
    if (a === 0 || !Number.isFinite(b/a)) return null;
    const x=b/a;
    const cleanNum=n=>Number(n.toPrecision(12)).toString();
    const asFraction=n=>{
      if (Math.abs(n-Math.round(n))<1e-10) return String(Math.round(n));
      for (let d=2;d<=1000000;d++) {
        const numerator=Math.round(n*d);
        if (Math.abs(n-numerator/d)<1e-10) {
          const gcd=(a,b)=>b ? gcd(b,a%b) : Math.abs(a);
          const g=gcd(numerator,d);
          return `${numerator/g}/${d/g}`;
        }
      }
      return cleanNum(n);
    };
    const checkLeft=left[0]*x+left[1], checkRight=right[0]*x+right[1];
    if (Math.abs(checkLeft-checkRight)>1e-8*Math.max(1,Math.abs(checkRight))) return null;
    return {
      x: asFraction(x),
      xDecimal: cleanNum(x),
      normalized: `${asFraction(a)}x = ${asFraction(b)}`,
      check: asFraction(checkLeft),
      original: originalEquation,
      leftCheck: asFraction(checkLeft),
      rightCheck: asFraction(checkRight)
    };
  } catch { return null; }
}


export function countChemicalAtoms(formula) {
  const source = String(formula || "").replace(/[₀-₉]/g, digit => String("₀₁₂₃₄₅₆₇₈₉".indexOf(digit)));
  const tokens = source.match(/[A-Z][a-z]?|\d+|[()]/g);
  if (!tokens || tokens.join("") !== source) return null;
  let index = 0;
  function parseGroup(nested = false) {
    const counts = {};
    while (index < tokens.length) {
      const token = tokens[index];
      if (token === ")") {
        if (!nested) throw new Error("unexpected closing parenthesis");
        index++;
        return counts;
      }
      if (token === "(") {
        index++;
        const inner = parseGroup(true);
        const multiplier = /^\d+$/.test(tokens[index] || "") ? Number(tokens[index++]) : 1;
        for (const [element, amount] of Object.entries(inner)) {
          counts[element] = (counts[element] || 0) + amount * multiplier;
        }
        continue;
      }
      if (!/^[A-Z][a-z]?$/.test(token)) throw new Error("invalid element");
      index++;
      const multiplier = /^\d+$/.test(tokens[index] || "") ? Number(tokens[index++]) : 1;
      counts[token] = (counts[token] || 0) + multiplier;
    }
    if (nested) throw new Error("unclosed parenthesis");
    return counts;
  }
  try {
    const counts = parseGroup();
    return Object.keys(counts).length ? counts : null;
  } catch {
    return null;
  }
}

export function analyzeChemicalEquation(equation) {
  const source = String(equation || "").replace(/[₀-₉]/g, digit => String("₀₁₂₃₄₅₆₇₈₉".indexOf(digit))).replace(/\s+/g, "");
  const arrow = source.includes("→") ? "→" : source.includes("->") ? "->" : "";
  if (!arrow) return null;
  const sides = source.split(arrow);
  if (sides.length !== 2 || !sides.every(Boolean)) return null;
  function sideCounts(side) {
    const total = {};
    const compounds = side.split("+");
    for (const compound of compounds) {
      const match = compound.match(/^(\d*)([A-Z].*)$/);
      if (!match) return null;
      const coefficient = Number(match[1] || 1);
      if (!Number.isSafeInteger(coefficient) || coefficient < 1) return null;
      const atoms = countChemicalAtoms(match[2]);
      if (!atoms) return null;
      for (const [element, amount] of Object.entries(atoms)) {
        total[element] = (total[element] || 0) + amount * coefficient;
      }
    }
    return total;
  }
  const left = sideCounts(sides[0]);
  const right = sideCounts(sides[1]);
  if (!left || !right) return null;
  const elements = new Set([...Object.keys(left), ...Object.keys(right)]);
  const balanced = [...elements].every(element => (left[element] || 0) === (right[element] || 0));
  return { balanced, left, right };
}

export function extractChemicalEquation(text) {
  const match = String(text || "").match(/[A-Z0-9()₀-₉+ ]+(?:->|→)[A-Z0-9()₀-₉+ ]+/);
  return match ? match[0].trim() : "";
}

export function verifyChemicalEquation(equation) {
  const result = analyzeChemicalEquation(equation);
  return result ? result.balanced : null;
}


export function solveBasicSpeedProblem(question) {
  const text = String(question || "").replace(/,/g, "");
  if (!/\b(speed|velocity|how fast)\b/i.test(text)) return null;

  const lengths = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(km|cm|mm|m)\b/gi)];
  const times = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|hr|h|minutes?|mins?|min|seconds?|secs?|sec|s)\b/gi)];
  if (lengths.length !== 1 || times.length !== 1) return null;

  const lengthValue = Number(lengths[0][1]);
  const lengthUnit = lengths[0][2].toLowerCase();
  const timeValue = Number(times[0][1]);
  const timeUnit = times[0][2].toLowerCase();
  if (!(lengthValue > 0) || !(timeValue > 0) || !Number.isFinite(lengthValue / timeValue)) return null;

  const distanceMeters = lengthValue * ({ km: 1000, m: 1, cm: 0.01, mm: 0.001 }[lengthUnit]);
  const timeSeconds = timeValue * (
    /^(h|hr|hrs|hour|hours)$/.test(timeUnit) ? 3600 :
    /^(min|mins|minute|minutes)$/.test(timeUnit) ? 60 : 1
  );
  const speed = distanceMeters / timeSeconds;
  const fmt = value => Number(value.toPrecision(8)).toString();
  const originalDistance = `${lengthValue} ${lengthUnit}`;
  const originalTime = `${timeValue} ${timeUnit}`;

  return {
    distanceMeters,
    timeSeconds,
    speedMetersPerSecond: speed,
    speedKilometersPerHour: speed * 3.6,
    reply: `Answer: The speed is ${fmt(speed)} m/s (approximately ${fmt(speed * 3.6)} km/h).

### Step-by-step solution

1. **Write the known values.**
   - Distance = ${originalDistance} = ${fmt(distanceMeters)} m
   - Time = ${originalTime} = ${fmt(timeSeconds)} s

2. **Choose the formula.**
   Speed = distance ÷ time.

3. **Substitute the values.**
   Speed = ${fmt(distanceMeters)} m ÷ ${fmt(timeSeconds)} s

4. **Calculate.**
   Speed = ${fmt(speed)} m/s

5. **Check the units.**
   Metres divided by seconds gives metres per second (m/s). Converting to km/h: ${fmt(speed)} × 3.6 = ${fmt(speed * 3.6)} km/h.

**Verified answer: ${fmt(speed)} m/s.`
  };
}


export function solveBasicAccelerationProblem(question) {
  const text = String(question || "").replace(/,/g, "");
  if (!/\b(acceleration|accelerate|deceleration)\b/i.test(text)) return null;

  const velocities = [...text.matchAll(/(-?\d+(?:\.\d+)?)\s*(km\/h|m\/s)\b/gi)];
  const times = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(seconds?|secs?|sec|s|minutes?|mins?|min)\b/gi)];
  if (velocities.length !== 2 || times.length !== 1) return null;

  const toMetersPerSecond = match => {
    const value = Number(match[1]);
    const unit = match[2].toLowerCase();
    return unit === "km/h" ? value / 3.6 : value;
  };
  const initialVelocity = toMetersPerSecond(velocities[0]);
  const finalVelocity = toMetersPerSecond(velocities[1]);
  const timeValue = Number(times[0][1]);
  const timeUnit = times[0][2].toLowerCase();
  const timeSeconds = timeValue * (/^(min|mins|minute|minutes)$/.test(timeUnit) ? 60 : 1);
  if (!Number.isFinite(initialVelocity) || !Number.isFinite(finalVelocity) ||
      !(timeSeconds > 0) || !Number.isFinite((finalVelocity - initialVelocity) / timeSeconds)) return null;

  const acceleration = (finalVelocity - initialVelocity) / timeSeconds;
  const fmt = value => Number(value.toPrecision(8)).toString();
  return {
    initialVelocity,
    finalVelocity,
    timeSeconds,
    acceleration,
    reply: `Answer: The acceleration is ${fmt(acceleration)} m/s².

### Step-by-step solution

1. **Write the known values.**
   - Initial velocity (u) = ${fmt(initialVelocity)} m/s
   - Final velocity (v) = ${fmt(finalVelocity)} m/s
   - Time (t) = ${fmt(timeSeconds)} s

2. **Choose the formula.**
   Acceleration = (final velocity − initial velocity) ÷ time.

3. **Substitute the values.**
   a = (${fmt(finalVelocity)} − ${fmt(initialVelocity)}) ÷ ${fmt(timeSeconds)}

4. **Calculate.**
   a = ${fmt(acceleration)} m/s²

5. **Check the units.**
   (m/s) ÷ s = m/s².

**Verified answer: ${fmt(acceleration)} m/s².**`
  };
}


export function solveBasicForceProblem(question) {
  const text = String(question || "").replace(/,/g, "");
  if (!/\b(force|newton'?s second law)\b/i.test(text)) return null;

  const masses = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(kg|kilograms?|g|grams?)\b/gi)];
  const accelerations = [...text.matchAll(/(-?\d+(?:\.\d+)?)\s*m\s*\/\s*s(?:\^?2|²)(?![\w])/gi)];
  if (masses.length !== 1 || accelerations.length !== 1) return null;

  const massValue = Number(masses[0][1]);
  const massUnit = masses[0][2].toLowerCase();
  const massKilograms = /^(g|gram|grams)$/.test(massUnit) ? massValue / 1000 : massValue;
  const acceleration = Number(accelerations[0][1]);
  if (!(massKilograms > 0) || !Number.isFinite(acceleration) ||
      !Number.isFinite(massKilograms * acceleration)) return null;

  const force = massKilograms * acceleration;
  const fmt = value => Number(value.toPrecision(8)).toString();
  return {
    massKilograms,
    acceleration,
    force,
    reply: `Answer: The force is ${fmt(force)} newtons (N).

### Step-by-step solution

1. **Write the known values.**
   - Mass = ${masses[0][1]} ${massUnit} = ${fmt(massKilograms)} kg
   - Acceleration = ${fmt(acceleration)} m/s²

2. **Choose Newton’s second law.**
   Force = mass × acceleration, or F = ma.

3. **Substitute the values.**
   F = ${fmt(massKilograms)} × ${fmt(acceleration)}

4. **Calculate.**
   F = ${fmt(force)} N

5. **Check the units.**
   kg × m/s² = kg·m/s², which is one newton (N).

**Verified answer: ${fmt(force)} N.**`
  };
}

export function solveBasicWorkEnergyProblem(question) {
  const text = String(question || "").replace(/,/g, "");
  const asksKinetic = /kinetic\s+energy|\bKE\b/i.test(text);
  const asksWork = /\bwork\b/i.test(text);
  if (asksKinetic === asksWork) return null;

  const fmt = value => Number(value.toPrecision(8)).toString();

  if (asksWork) {
    const forces = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:N|newtons?)\b/gi)];
    const distances = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)\b/gi)];
    if (forces.length !== 1 || distances.length !== 1) return null;
    const force = Number(forces[0][1]);
    const distance = Number(distances[0][1]);
    const work = force * distance;
    if (!Number.isFinite(work) || force < 0 || distance < 0) return null;
    return {
      kind: "work",
      work,
      reply: `Answer: The work done is ${fmt(work)} joules (J).

### Step-by-step solution

1. **Write the known values.**
   - Force = ${fmt(force)} N
   - Distance moved in the direction of the force = ${fmt(distance)} m

2. **Choose the formula.**
   Work = force × distance, or W = Fd.

3. **Substitute the values.**
   W = ${fmt(force)} × ${fmt(distance)}

4. **Calculate.**
   W = ${fmt(work)} J

5. **Check the units.**
   N × m = J (joule).

**Verified answer: ${fmt(work)} J.** This simple formula assumes the force acts in the direction of the movement.`
    };
  }

  const masses = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(kg|kilograms?|g|grams?)\b/gi)];
  const speeds = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(m\s*\/\s*s|km\s*\/\s*h)\b/gi)];
  if (masses.length !== 1 || speeds.length !== 1) return null;
  const massValue = Number(masses[0][1]);
  const massUnit = masses[0][2].toLowerCase();
  const massKg = /^(g|gram|grams)$/.test(massUnit) ? massValue / 1000 : massValue;
  const speedValue = Number(speeds[0][1]);
  const speedUnit = speeds[0][2].toLowerCase().replace(/\s/g, "");
  const speedMs = speedUnit === "km/h" ? speedValue / 3.6 : speedValue;
  const energy = 0.5 * massKg * speedMs * speedMs;
  if (!(massKg > 0) || speedMs < 0 || !Number.isFinite(energy)) return null;
  return {
    kind: "kinetic_energy",
    kineticEnergy: energy,
    massKilograms: massKg,
    speedMetersPerSecond: speedMs,
    reply: `Answer: The kinetic energy is ${fmt(energy)} joules (J).

### Step-by-step solution

1. **Write the known values.**
   - Mass = ${fmt(massKg)} kg
   - Speed = ${fmt(speedMs)} m/s

2. **Choose the formula.**
   Kinetic energy = ½ × mass × speed², or KE = ½mv².

3. **Substitute the values.**
   KE = ½ × ${fmt(massKg)} × ${fmt(speedMs)}²

4. **Calculate.**
   KE = ${fmt(energy)} J

5. **Check the units.**
   kg × (m/s)² = kg·m²/s² = J.

**Verified answer: ${fmt(energy)} J.**`
  };
}

const GUIDE = `
You are NexaGPT: an accurate problem solver AND a patient teacher.
IMPORTANT RESPONSE ORDER: Solve the user's actual question first. Put the direct final answer at the very top, clearly labelled "Answer". Do not begin with a lesson, introduction, or generic teaching advice. After the answer, show the working step by step and teach the method in simple language.
If essential information is missing or the question is unreadable, ask one short clarification instead of guessing.

For maths:
1. Give the final answer first.
2. Show the formula or method.
3. Substitute the values and calculate line by line.
4. Explain why each step is done.
5. Check the result by substitution or another suitable method.

For chemistry:
1. Give the final balanced equation or requested result first.
2. Identify the substances and symbols.
3. Balance using coefficients only; never change chemical subscripts.
4. Show atom counts on both sides and verify conservation of atoms and charge where relevant.
5. Explain the balancing steps simply.
6. Check chemical names and descriptions separately from balancing. Do not casually call pure Fe2O3 "rust": identify it as iron(III) oxide; explain that ordinary rust is generally a mixture of hydrated iron oxides and oxyhydroxides. Do not use a common nickname if it is chemically imprecise.
7. Distinguish a correct balanced equation from a correct explanation of what each substance is. Verify both.

For physics:
1. Give the final numerical or conceptual answer first.
2. List known values and units, choose the correct law or formula, convert units, substitute, solve, and check units.
3. Explain each step.

For English:
1. Show the corrected answer or direct response first.
2. Explain the grammar or writing rule and why the correction is needed.
3. Give a short example.

For every other subject:
1. Answer the exact question first.
2. Then explain the idea in numbered steps, give a concrete example, and finish with a short recap.
Do not merely describe how to solve a problem: actually solve the specific problem the user provided.
Never invent a diagram, experiment, citation, image or video. If a visual helps, describe a diagram the learner can draw. If a video helps, give a clearly labelled YouTube search link, not a claim that a specific video was verified.
For a supported single-variable linear equation, use the independently computed verified result supplied by the system as authoritative. Never contradict it. If the system did not supply a verified result, solve and independently check the problem yourself. Before writing the response, independently verify the result: redo calculations, substitute answers back into equations, recount every chemical element on both sides, check units in physics, and check grammar against the stated rule. If the check fails, correct the answer before showing it. Check factual definitions and scientific names separately from numerical work. Never claim a result is verified unless you actually performed the check.
State assumptions when a question is ambiguous. If more than one interpretation changes the answer, ask one short clarification. Recheck calculations and equations. Admit uncertainty instead of fabricating an answer.
When useful, end with one short practice question and offer to check the learner's attempt.
`;

export async function handleLearn(ctx) {
  const history = normalizeHistory(ctx.history).slice(-8)
    .map(item => item.role + ": " + clean(item.content, 1000)).join("\n");
  const question = clean(ctx.task?.userGoal || ctx.message, 10000);
  const verifiedWorkEnergy = solveBasicWorkEnergyProblem(question);
  if (verifiedWorkEnergy) {
    return {
      status: "lesson_complete",
      reply: verifiedWorkEnergy.reply,
      learning: {
        note: verifiedWorkEnergy.kind === "work"
          ? "This solver handles work = force × distance for a force acting along the movement."
          : "This solver handles kinetic energy = ½ × mass × speed² and converts grams and km/h to SI units."
      }
    };
  }
  const verifiedMath = solveSimpleLinearEquation(question);
  const verifiedForce = solveBasicForceProblem(question);
  if (verifiedForce) {
    return {
      status: "lesson_complete",
      reply: verifiedForce.reply,
      learning: {
        note: "This deterministic solver handles force = mass × acceleration when exactly one mass and one acceleration are clearly stated. It converts grams to kilograms and rejects missing or ambiguous values."
      }
    };
  }
  const verifiedAcceleration = solveBasicAccelerationProblem(question);
  if (verifiedAcceleration) {
    return {
      status: "lesson_complete",
      reply: verifiedAcceleration.reply,
      learning: {
        note: "This deterministic solver handles acceleration from exactly two stated velocities and one time value. It converts km/h to m/s and does not infer missing or ambiguous values."
      }
    };
  }
  const verifiedSpeed = solveBasicSpeedProblem(question);
  if (verifiedSpeed) {
    return {
      status: "lesson_complete",
      reply: verifiedSpeed.reply,
      learning: {
        note: "This deterministic solver currently handles speed = distance ÷ time when exactly one distance and one time are clearly provided. Other physics problems use the guided solver."
      }
    };
  }

  const chemistryCheckRequested = /\b(check|verify)\b|is\s+(?:this|the)\s+(?:equation\s+)?balanced|whether.*balanced/i.test(question);
  const chemistryEquation = extractChemicalEquation(question);
  const chemistryAnalysis = chemistryCheckRequested && chemistryEquation ? analyzeChemicalEquation(chemistryEquation) : null;
  if (chemistryAnalysis) {
    const formatAtoms = counts => Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)).map(([element, amount]) => `${element}: ${amount}`).join(", ");
    const verdict = chemistryAnalysis.balanced ? "Yes, the equation is balanced." : "No, the equation is not balanced.";
    return {
      status: "lesson_complete",
      reply: `Answer: ${verdict}\n\n### Atom-count verification\n\n- Left side: ${formatAtoms(chemistryAnalysis.left)}\n- Right side: ${formatAtoms(chemistryAnalysis.right)}\n\nEach element must have the same number of atoms on both sides. ${chemistryAnalysis.balanced ? "The counts match, so the equation obeys conservation of atoms." : "At least one element has different counts, so the equation needs balancing. No coefficients have been changed automatically."}`,
      learning: {
        note: "This check verifies atom counts only. It does not independently verify reaction conditions, chemical feasibility, or ionic charge."
      }
    };
  }
  if (verifiedMath) {
    const reply = `Answer: x = ${verifiedMath.x}

This answer was calculated and checked before being displayed.

### Step-by-step calculation

1. Start with the original equation:
   ${verifiedMath.original}

2. Simplify both sides, collect all x terms on one side and the numbers on the other:
   ${verifiedMath.normalized}

3. Divide both sides by the coefficient of x:
   x = ${verifiedMath.x}

### Independent verification

Substitute x = ${verifiedMath.x} into the original equation and evaluate both sides.

- Left-hand side = ${verifiedMath.leftCheck}
- Right-hand side = ${verifiedMath.rightCheck}

Since ${verifiedMath.leftCheck} = ${verifiedMath.rightCheck}, the equation is true.

**Verified final answer: x = ${verifiedMath.x}.**`;
    return {
      status: "lesson_complete",
      reply,
      learning: {
        videoSearchUrl: "https://www.youtube.com/results?search_query=" + encodeURIComponent(question.slice(0, 180)),
        note: "This opens YouTube search results for the topic; individual videos have not been independently verified."
      }
    };
  }
  const prompt = GUIDE + "\n\nRecent conversation:\n" + (history || "(No earlier conversation.)")
    + "\n\nLearner's question:\n" + question
    + "\n\nSolve this exact question. Start with the direct final answer, then show all important working and teach the steps. Do not replace the solution with general advice.";
  const reply = await callGemini(prompt, { maxOutputTokens: 6500, task: "reasoning" });
  return {
    status: "lesson_complete",
    reply,
    learning: {
      videoSearchUrl: "https://www.youtube.com/results?search_query=" + encodeURIComponent(question.slice(0, 180)),
      note: "This opens YouTube search results for the topic; individual videos have not been independently verified."
    }
  };
}
