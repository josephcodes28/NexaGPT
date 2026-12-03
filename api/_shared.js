// Backward-compatible bridge for engines that still import helpers from api/_shared.js.
// The canonical implementations live in lib/shared.js.
export {
  callGemini,
  clean,
  normalizeHistory,
  parseJson,
  response,
  send
} from "../lib/shared.js";
