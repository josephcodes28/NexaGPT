import { callGemini, clean, normalizeHistory } from "../api/_shared.js";

const GUIDE = `
You are NexaGPT's patient and accurate tutor. Teach the learner, not just output an answer.
Identify the subject and exact task. If essential information is missing, ask one short question.
Use simple language suited to the learner.
Maths: state given values and required result, show formula, substitute, calculate line by line, then check.
Chemistry: identify substances and symbols, balance using coefficients only, show atom counts on both sides, and check conservation of atoms and charge where relevant.
Physics: list known values and units, choose the law or formula, convert units, substitute, solve, and check units.
English: explain the grammar or writing rule, show the corrected form, explain why, and give an example.
Other subjects: explain the core idea, give numbered steps, a concrete example and a short recap.
Never invent a diagram, experiment, citation or video. If a visual helps, describe a diagram the learner can draw. If a video helps, give a clearly labelled YouTube search link, not a claim that a specific video was verified.
State assumptions when a question is ambiguous. Recheck calculations and equations. Admit uncertainty.
When useful, end with one short practice question and offer to check the learner's attempt.
`;

export async function handleLearn(ctx) {
  const history = normalizeHistory(ctx.history).slice(-8)
    .map(item => item.role + ": " + clean(item.content, 1000)).join("\\n");
  const question = clean(ctx.task?.userGoal || ctx.message, 10000);
  const prompt = GUIDE + "\\n\\nRecent conversation:\\n" + (history || "(No earlier conversation.)")
    + "\\n\\nLearner's question:\\n" + question
    + "\\n\\nWrite a clear lesson with the correct answer and full working. Use numbered steps and readable equations. Do not hide important working.";
  const reply = await callGemini(prompt, { maxOutputTokens: 6500 });
  return {
    status: "lesson_complete",
    reply,
    learning: {
      videoSearchUrl: "https://www.youtube.com/results?search_query=" + encodeURIComponent(question.slice(0, 180)),
      note: "This opens YouTube search results for the topic; individual videos have not been independently verified."
    }
  };
}
