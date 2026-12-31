import { callGemini, parseJson, clean } from "./shared.js";

const ROUTES = new Set(["website", "app", "game", "jobs", "autopilot", "research", "learn", "image", "video", "ideas", "business", "chat"]);
const WEBSITE_TYPES = new Set(["frontend", "backend", "fullstack", "website"]);
const GAME_TYPES = new Set(["2d", "3d", "2d_and_3d", "game"]);
const MEDIA_ACTIONS = new Set(["image_generation", "image_edit", "image_to_video", "video_generation", "video_edit", "video_style_transfer", "video_idea", "media"]);

function fallbackIntent(text = "") {
  const value = String(text).toLowerCase();
  if (/\b(solve|calculate|balance|teach me|homework|assignment|equation|algebra|geometry|calculus|trigonometry|fractions|chemical equation|chemistry problem|physics problem|maths? question|mathematics|grammar|english question)\b/.test(value)) return "learn";
  if (/\b(jobs?|employment|vacanc(?:y|ies)|job opening|job application|job search|career opportunities|remote work|work from home|work-from-home|hiring|recruitment)\b/.test(value) || /\b(position|positions|role|roles)\b/.test(value) && /\b(remote|work|job|career|employment|apply|application|hiring)\b/.test(value) || /\b(find|search|look for|apply for|help me find|show me)\b[\s\S]{0,80}\b(job|jobs|work|employment|vacanc(?:y|ies)|position|positions|role|roles)\b/.test(value)) return "jobs";
  if (/\b(research|look up|lookup|search the web|latest|current|today|compare current|current prices|price comparison)\b/.test(value) && /\b(compare|find|search|research|look up|lookup|prices?|plans?|information|updates?|news|latest|current)\b/.test(value)) return "research";
  if (/\b(make money online|earn money online|make money from home|online income ideas|ways to earn online|profitable online business|side hustles?|passive income ideas|income streams)\b/.test(value)) return "ideas";
  if (/\b(businessos|manage my business|run my business|business operations|business problem|business health|sales report|sales are down|declining sales|sale|sales|revenue|income|expense|expenses|profit|loss|losses|cash flow|bookkeeping|financial records|finance ledger|record.{0,30}(sale|expense|income)|add.{0,20}expense|money (received|spent)|inventory|stock levels|customer records|customer retention|staff management|business growth|grow.{0,25}business|growth strategy|business plan|competitor analysis|marketing campaign|order management|orders|business owner)\b/.test(value)) return "business";
  if (/\b(promote|advertise|market|marketing|promotion)\b/.test(value) && /\b(business|shop|store|brand|products?|services?|customers?)\b/.test(value) && !/\b(website|web site|webpage|web page|landing page|online store|e-?commerce|app|application|game|image|photo|picture|video|clip)\b/.test(value)) return "business";
  if (/\b(website|web site|webpage|web page|landing page|online store|e-?commerce|business site|portfolio site|barber|salon|restaurant|hotel|church website|real estate site|booking site|frontend|front[- ]end|backend|back[- ]end|full[- ]stack)\b/.test(value)) return "website";
  if (/\b(build|create|make|design|develop)\b[\s\S]{0,70}\b(app|application|mobile app|web app)\b|\b(app|application)\b[\s\S]{0,70}\b(build|create|make|design|develop)\b/.test(value)) return "app";
  if (/\b(game|driving game|racing game|platformer|3d game|2d game|playable game)\b/.test(value)) return "game";
  if (/\b(autopilot|automatic work planner|find and rank opportunities)\b/.test(value)) return "autopilot";
  if (/\b(video|clip|footage|image.to.video|edit.{0,30}video|video idea|animate this|3d style)\b/.test(value)) return "video";
  if (/\b(image|picture|photo|illustration|character reference|draw|generate an image|edit this photo)\b/.test(value)) return "image";
  if (/\b(make money online|earn money online|make money from home|online income ideas|ways to earn online|profitable online business|side hustles?|passive income ideas|income streams)\b/.test(value)) return "ideas";
  if (/\b(youtube|niches?|channel idea|video ideas|content ideas|viral niche|trending niche|content trend|what is trending|popular niche|faceless channel|creator niche)\b/.test(value)) return "ideas";
  return "chat";
}


export function inferExplicitBuildRoute(message = "") {
  const value=String(message||"").toLowerCase();
  const candidates=[];
  const patterns=[
    ["game",/\b(?:build|create|make|design|develop|generate|i need|i want)\b[\s\S]{0,100}\b(?:video game|mobile game|browser game|playable game|game)\b/],
    ["app",/\b(?:build|create|make|design|develop|generate|i need|i want)\b[\s\S]{0,100}\b(?:mobile app|web app|banking app|bank app|fintech app|application|app)\b/],
    ["website",/\b(?:build|create|make|design|develop|generate|i need|i want)\b[\s\S]{0,100}\b(?:website|web site|webpage|web page|landing page|online store|e-?commerce site)\b/]
  ];
  for(const [route,pattern] of patterns){const match=pattern.exec(value);if(match)candidates.push({route,index:match.index});}
  if(!candidates.length){
    if(/\b(?:banking app|mobile app|web app|phone app|android app|ios app)\b/.test(value))return "app";
    if(/\b(?:2d game|3d game|video game|mobile game|browser game|playable game)\b/.test(value))return "game";
  }
  candidates.sort((a,b)=>a.index-b.index);
  return candidates[0]?.route||"";
}

function inferOperation(message = "") {
  const value = String(message).toLowerCase();
  if (/\b(continue|resume|pick up where|carry on)\b/.test(value)) return "continue";
  if (/\b(add|edit|update|change|modify|remove|delete|replace|fix|improve|include|extend)\b/.test(value) || /\bmake it\b/.test(value)) return "edit";
  if (/\b(find|search|look up)\b/.test(value)) return "find";
  return "create";
}

export function routeFromSavedProject(message = "", projectContext = null) {
  const project = projectContext?.project;
  if (!project || !["edit", "continue"].includes(inferOperation(message))) return "";
  const type = String(project.metadata?.artifactType || "").toLowerCase();
  if (type === "website") return "website";
  if (type === "app") return "app";
  if (type === "game") return "game";
  return "";
}

function inferWebsiteType(message = "") {
  const value = String(message).toLowerCase();
  if (/\b(full[- ]stack|frontend and backend|front[- ]end and back[- ]end|both frontend and backend|complete website with client and server)\b/.test(value)) return "fullstack";
  if (/\b(backend|back[- ]end|server[- ]side|api development|database|authentication|auth system|business logic)\b/.test(value)) return "backend";
  if (/\b(frontend|front[- ]end|user interface|\bui\b|html and css|responsive interface|browser interface)\b/.test(value)) return "frontend";
  return "website";
}

function inferGameType(message = "") {
  const value = String(message).toLowerCase();
  const wants2d = /\b(2d|two[- ]dimensional)\b/.test(value);
  const wants3d = /\b(3d|three[- ]dimensional)\b/.test(value);
  if (wants2d && wants3d) return "2d_and_3d";
  if (wants3d) return "3d";
  if (wants2d) return "2d";
  return "game";
}

function inferMediaAction(message = "", route = "image") {
  const value = String(message).toLowerCase();
  if (/(turn|convert|transform|animate).{0,45}(image|picture|photo).{0,35}(video|motion)|\bimage[- ]to[- ]video\b/.test(value)) return "image_to_video";
  if (/\b(video style transfer|video.{0,20}3d style|make.{0,20}video.{0,20}3d|change.{0,20}video style)\b/.test(value)) return "video_style_transfer";
  if (/\b(edit|trim|cut|subtitle|caption).{0,35}(video|clip)\b/.test(value)) return "video_edit";
  if (/\b(generate|create|make).{0,35}(video|clip|animation)\b/.test(value)) return "video_generation";
  if (/\b(edit|retouch|remove|change).{0,35}(image|photo|picture)\b/.test(value)) return "image_edit";
  if (/\b(generate|create|draw).{0,35}(image|photo|picture|illustration)\b/.test(value)) return "image_generation";
  return route === "video" ? "video_idea" : "media";
}

export function normalizeTask(task, message) {
  const explicitBuildRoute = inferExplicitBuildRoute(message);
  const route = explicitBuildRoute || (ROUTES.has(task?.route) ? task.route : fallbackIntent(message));
  return {
    route,
    websiteType: route === "website" ? (inferWebsiteType(message) !== "website" ? inferWebsiteType(message) : (WEBSITE_TYPES.has(task?.websiteType) ? task.websiteType : "website")) : null,
    gameType: route === "game" ? (inferGameType(message) !== "game" ? inferGameType(message) : (GAME_TYPES.has(task?.gameType) ? task.gameType : "game")) : null,
    mediaAction: ["image", "video"].includes(route) ? (inferMediaAction(message, route) !== "media" && inferMediaAction(message, route) !== "video_idea" ? inferMediaAction(message, route) : (MEDIA_ACTIONS.has(task?.mediaAction) ? task.mediaAction : inferMediaAction(message, route))) : null,
    operation: (inferOperation(message) !== "create" && (!task?.operation || task.operation === "create" || task.operation === "other")) ? inferOperation(message) : (clean(task?.operation, 80) || inferOperation(message)),
    userGoal: clean(task?.userGoal, 1200) || clean(message, 1200),
    requirements: Array.isArray(task?.requirements) ? task.requirements.slice(0, 20).map(x => clean(x, 300)).filter(Boolean) : [],
    constraints: Array.isArray(task?.constraints) ? task.constraints.slice(0, 20).map(x => clean(x, 300)).filter(Boolean) : [],
    needsClarification: Boolean(task?.needsClarification),
    clarificationQuestion: clean(task?.clarificationQuestion, 500),
    unsupportedCapability: clean(task?.unsupportedCapability, 120)
  };
}

export async function understandRequest(ctx) {
  // Avoid a paid/fragile JSON-classification call for clear, common routes.
  // This keeps job searches working when Gemini is overloaded and Groq's
  // best-effort JSON response cannot satisfy the intent schema.
  const obviousRoute = fallbackIntent(ctx.message);
  const simpleRoute = ["jobs", "research", "ideas", "learn", "website", "app", "game", "image", "video"].includes(obviousRoute);
  if (simpleRoute && !ctx.selection?.kind) {
    const savedProjectRoute = routeFromSavedProject(ctx.message, ctx.projectContext);
    return normalizeTask({ route: savedProjectRoute || obviousRoute }, ctx.message);
  }
  if (ctx.selection?.kind && ROUTES.has(ctx.selection.kind)) {
    return normalizeTask({
      route: ctx.selection.kind,
      operation: "build_selected_concept",
      userGoal: ctx.message,
      requirements: [ctx.selection.title, ctx.selection.designBrief || ctx.selection.description].filter(Boolean)
    }, ctx.message);
  }

  const history = Array.isArray(ctx.history)
    ? ctx.history.slice(-8).map(item => item.role + ": " + clean(item.content, 1200)).join("\n")
    : "";
  const attachmentSummary = (ctx.attachments || []).map(file => ({
    name: clean(file?.name, 120),
    type: clean(file?.type, 80)
  }));

  const prompt = `You are the intent-understanding and task-planning layer for NexaGPT, an AI digital worker.
Interpret meaning, not isolated keywords. Use conversation context to resolve "make it 3D", "edit that", "continue the project", and references to prior work. If a saved project context is supplied, treat it as the current source of truth for that project; preserve its name, requirements, decisions and progress, and do not start a duplicate project.
Do not claim actions have been performed. Select exactly one route: website, app, game, jobs, autopilot, research, learn, image, video, ideas, business, chat. Use learn for academic questions, tutoring, maths, science, chemistry, physics and English. Use research for explicit web research, looking up facts, latest/current information or source-backed comparisons; do not use it for ordinary explanations that do not need fresh sources. Use ideas for niche discovery, current creator trends, viral-content research and content strategy; the ideas engine must use live web search and distinguish evidence from speculation. Use business for business operations, sales, expenses, profit, customers, inventory, staff, marketing and business problem-solving. Use website/app for building digital products for a business. Use autopilot when the user explicitly asks to run or open the autonomous work planner; use jobs for a simple job search.
websiteType must distinguish frontend (HTML/CSS/browser UI), backend (server/API/database/auth/business logic), fullstack (both), website (general/unspecified).
gameType must distinguish 2d (flat 2D gameplay), 3d (spatial 3D scenes/camera/models), 2d_and_3d, game. A 3D-styled website is not a 3D game.
mediaAction: image_generation, image_edit, image_to_video, video_generation, video_edit, video_style_transfer, video_idea, media. "Turn this image into a video" means image_to_video. "Make this video 3D style" means video_style_transfer.
jobs means finding opportunities or preparing/applying for jobs. ideas means niches/content strategy. Ordinary email writing/sending and client communication route to chat unless a dedicated route exists.
Infer operation: create, edit, transform, find, apply, communicate, remember, continue, explain, other.
Capture explicit requirements and constraints faithfully. If the user asks to remember/continue a project, preserve it as that project, not a new project.
If an attachment is present, treat it as an input asset for edit/transform requests.
For multiple tasks, select the first actionable task and list the remaining tasks as requirements. Ask one question only if a necessary choice cannot be inferred.
Return JSON only:
{"route":"...","websiteType":"frontend|backend|fullstack|website|null","gameType":"2d|3d|2d_and_3d|game|null","mediaAction":"image_generation|image_edit|image_to_video|video_generation|video_edit|video_style_transfer|video_idea|media|null","operation":"...","userGoal":"...","requirements":["..."],"constraints":["..."],"needsClarification":false,"clarificationQuestion":"","unsupportedCapability":""}
Conversation:
${history}
Current request:
${clean(ctx.message, 12000)}
Attachments:
${JSON.stringify(attachmentSummary)}
Saved projects available to this account:
${JSON.stringify((ctx.projects || []).slice(0, 20))}
Active project context:
${JSON.stringify(ctx.projectContext || null)}
`;

  try {
    const raw = await callGemini(prompt, { json: true, maxOutputTokens: 1800, task: "intent" });
    const parsed = parseJson(raw, null);
    if (parsed && ROUTES.has(parsed.route)) {
      const savedProjectRoute = routeFromSavedProject(ctx.message, ctx.projectContext);
      if (savedProjectRoute) {
        parsed.route = savedProjectRoute;
        parsed.operation = inferOperation(ctx.message);
      }
      return normalizeTask(parsed, ctx.message);
    }
  } catch (error) {
    console.warn("NexaGPT request understanding fallback:", error?.message || error);
  }
  const savedProjectRoute = routeFromSavedProject(ctx.message, ctx.projectContext);
  return normalizeTask({ route: savedProjectRoute || fallbackIntent(ctx.message) }, ctx.message);
}

import { handleWebsite } from "../engines/website.js";
import { handleApp } from "../engines/app.js";
import { handleGame } from "../engines/game.js";
import { handleJobs } from "../engines/jobs.js";
import { handleAutopilot } from "../engines/autopilot.js";
import { handleResearch } from "../engines/research.js";
import { handleLearn } from "../engines/learn.js";
import { handleMedia } from "../engines/media.js";
import { handleIdeas } from "../engines/ideas.js";
import { handleBusiness } from "../engines/business.js";
import { handleChat } from "../engines/chat.js";

export function detectIntent(text, selection) {
  if (selection?.kind && ROUTES.has(selection.kind)) return selection.kind;
  return inferExplicitBuildRoute(text) || fallbackIntent(text);
}

export function isPremiumBuildLocked(ctx = {}, task = {}) {
  if (ctx.plan !== "free" || !["website", "app", "game"].includes(task.route)) return false;
  const hasSelectedConcept = Boolean(ctx.selection?.kind === task.route);
  const savedType = String(ctx.projectContext?.project?.metadata?.artifactType || "").toLowerCase();
  const editsSavedBuild = savedType === task.route && ["edit", "continue"].includes(task.operation);
  return hasSelectedConcept || editsSavedBuild;
}

export function isProjectApprovalPending(ctx = {}, task = {}) {
  return ["website", "app", "game"].includes(task.route) &&
    ctx.selection?.kind === task.route &&
    ctx.selection?.approvalStage !== "approved";
}

function projectApprovalPlan(ctx, task) {
  const type = task.route;
  const selected = ctx.selection || {};
  const title = clean(selected.title, 120) || "Your " + type + " project";
  const brief = clean(selected.designBrief || selected.description || task.userGoal || ctx.message, 1200);
  const featureSource = [selected.features, selected.screens, selected.structure, selected.mechanics, selected.controls]
    .find(items => Array.isArray(items) && items.length);
  const features = Array.isArray(featureSource) ? featureSource.slice(0, 10).map(item => clean(item, 180)).filter(Boolean) : [];
  const design = clean(selected.description || selected.designBrief, 1200);
  const architecture = type === "website"
    ? "Mobile-first responsive website. NexaGPT will generate the front end and validate its core interactions. Any live database, payments, messaging or production hosting integration will be clearly identified if separate credentials or services are needed."
    : type === "app"
      ? "Mobile-first app structure with its screens, navigation and working prototype interactions. Secure accounts, live financial services, push notifications or external APIs require their own verified backend and provider setup."
      : "Playable game prototype using the selected 2D or 3D direction, with touch-friendly controls and a tested gameplay loop. Online multiplayer, purchases, ads and cloud saves will not be claimed unless genuinely integrated.";
  const deliverables = type === "website"
    ? "Complete website files, responsive styling, JavaScript interactions, and a validation summary."
    : type === "app"
      ? "App interface files, screen navigation, core interactions, and a validation summary."
      : "Game files, playable controls, gameplay loop, and a validation summary.";
  const stages = [
    "Create the approved design and project structure.",
    "Build the main screens or pages and their core interactions.",
    "Add the features and controls described in the selected concept.",
    "Check file completeness, mobile layout and key interactions; fix issues found.",
    "Present the generated files and clearly report any integrations that still need setup."
  ];
  return {
    reply: "Here is the project proposal for " + title + ". Review the design, features and build stages below. I will not generate project files until you approve this proposal.",
    projectPlan: { type, title, brief, design, features, architecture, deliverables, stages },
    premiumRequired: false,
    approvalRequired: true
  };
}

function freeBuildPlan(ctx, task) {
  const proposal = projectApprovalPlan(ctx, task);
  return {
    ...proposal,
    reply: proposal.reply + "\n\nYour Free plan includes project concepts, planning, coding guidance and debugging. Automatic project generation is a Premium feature. No project files have been generated.",
    premiumRequired: true,
    requiredPlan: "premium"
  };
}

export async function dispatch(ctx) {
  const task = await understandRequest(ctx);
  if (task.needsClarification && task.clarificationQuestion) {
    return { reply: task.clarificationQuestion, task };
  }
  if (isPremiumBuildLocked(ctx, task)) {
    return { ...freeBuildPlan(ctx, task), task };
  }
  if (isProjectApprovalPending(ctx, task)) {
    return { ...projectApprovalPlan(ctx, task), task };
  }
  const engines = {
    website: handleWebsite,
    app: handleApp,
    game: handleGame,
    jobs: handleJobs,
    autopilot: handleAutopilot,
    research: handleResearch,
    learn: handleLearn,
    image: handleMedia,
    video: handleMedia,
    ideas: handleIdeas,
    business: handleBusiness,
    chat: handleChat
  };
  const engine = engines[task.route] || handleChat;
  const result = await engine({ ...ctx, intent: task.route, task });
  return { ...result, task };
}
