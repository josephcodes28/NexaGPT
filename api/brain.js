import { dispatch } from "../lib/dispatcher.js";
import { clean, normalizeHistory, send, withModelTrace } from "../lib/shared.js";
import { requireUser } from "../lib/auth.js";
import { listProjects, loadProjectContext, saveProject, addProjectMemory } from "../lib/memory-store.js";
import { consumeAiRequest } from "../lib/usage-store.js";


function isAccountUsageQuestion(message) {
  return /\b(?:what(?:'s| is)\s+my\s+(?:account|current\s+plan|plan|usage)|my\s+(?:account\s+)?(?:plan|usage|monthly\s+requests|request\s+limit|remaining\s+requests)|how\s+many\s+(?:ai\s+)?requests?\s+(?:have\s+i\s+used|do\s+i\s+have\s+remaining|are\s+left)|account\s+(?:status|usage|plan)|(?:free|premium)\s+plan\s+(?:limit|usage)|remaining\s+(?:ai\s+)?requests?)\b/i.test(String(message || ""));
}

function projectSlug(value) {
  return String(value || "project").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "project";
}

function safeProjectSummary(result) {
  const artifact = result?.artifact;
  if (!artifact) return "";
  const title = clean(artifact.title, 160);
  const summary = clean(artifact.summary, 1800);
  const features = Array.isArray(artifact.features) ? artifact.features.slice(0, 12).map(x => clean(x, 180)).filter(Boolean) : [];
  return [title && `Project: ${title}`, summary, features.length ? `Implemented/planned features: ${features.join("; ")}` : ""].filter(Boolean).join("\n").slice(0, 5000);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { success: false, error: "Use POST." });

  try {
    const user = await requireUser(req);
    const body = req.body || {};
    const message = clean(body.message, 12000);
    const selection = body.selection && typeof body.selection === "object" ? body.selection : null;
    const history = normalizeHistory(body.history);
    const attachments = Array.isArray(body.attachments) ? body.attachments.slice(0, 3) : [];

    if (!message && !attachments.length) {
      return send(res, 400, { success: false, error: "Please describe what you want NexaGPT to do." });
    }

    let usage;
    try {
      usage = await consumeAiRequest(user.id);
    } catch (usageError) {
      console.error("NexaGPT usage metering is not ready:", usageError);
      return send(res, 503, {
        success: false,
        error: "Account usage storage is not ready. Run database/nexagpt-plans-billing.sql in Neon, then retry."
      });
    }
    if (!usage.allowed) {
      return send(res, 429, {
        success: false,
        code: "MONTHLY_LIMIT_REACHED",
        error: `You have used all ${usage.limit} AI requests included in your ${usage.plan} plan this month. Upgrade to Premium for a higher limit.`,
        account: usage
      });
    }

    if (isAccountUsageQuestion(message)) {
      const planName = usage.plan === "premium" ? "Premium" : "Free";
      const reply = [
        `Your current NexaGPT plan is **${planName}**.`,
        `You have used **${usage.used} of ${usage.limit}** AI requests this month.`,
        `You have **${usage.remaining} requests remaining** this month.`,
        `Usage period: ${usage.period}.`,
        usage.plan === "free"
          ? "Your Free plan includes 25 AI requests per month."
          : "Your Premium plan includes 1,000 AI requests per month."
      ].join("\n\n");
      return send(res, 200, {
        success: true,
        reply,
        account: {
          plan: usage.plan,
          used: usage.used,
          limit: usage.limit,
          remaining: usage.remaining,
          period: usage.period
        },
        memory: { available: true, saved: false, note: "Account details were retrieved directly from the authenticated account usage database." }
      });
    }

    let projectList = [];
    let memoryAvailable = true;
    let selectedProjectId = clean(body.projectId, 120);
    let projectContext = null;

    try {
      projectList = await listProjects({ ownerKey: user.id, limit: 30 });
      if (selectedProjectId) {
        projectContext = await loadProjectContext({ ownerKey: user.id, projectId: selectedProjectId, limit: 30 });
        if (!projectContext.project) {
          selectedProjectId = "";
          projectContext = null;
        }
      } else {
        const normalizedMessage = message.toLowerCase();
        const namedMatch = projectList.find(project => {
          const name = String(project.name || "").toLowerCase();
          return name.length > 3 && normalizedMessage.includes(name);
        });
        if (namedMatch) {
          selectedProjectId = namedMatch.project_id;
          projectContext = await loadProjectContext({ ownerKey: user.id, projectId: selectedProjectId, limit: 30 });
        } else if (/\b(continue|resume|pick up|where we stopped|previous project|last project)\b/i.test(message) && projectList.length === 1) {
          selectedProjectId = projectList[0].project_id;
          projectContext = await loadProjectContext({ ownerKey: user.id, projectId: selectedProjectId, limit: 30 });
        }
      }
    } catch (error) {
      memoryAvailable = false;
      console.warn("NexaGPT project memory retrieval unavailable:", error?.message || error);
    }

    let businessContext = null;
    try {
      const savedBusiness = await loadProjectContext({
        ownerKey: user.id,
        projectId: "nexagpt-businessos-profile",
        limit: 20
      });
      if (savedBusiness.project) {
        businessContext = {
          project: savedBusiness.project,
          memories: savedBusiness.memories,
          profile: savedBusiness.project.metadata?.businessProfile || null
        };
      }
    } catch (error) {
      console.warn("NexaGPT BusinessOS profile retrieval unavailable:", error?.message || error);
    }

    const { value: result, trace: modelTrace } = await withModelTrace(() => dispatch({
      message,
      selection,
      history,
      attachments,
      settings: body.settings && typeof body.settings === "object" ? body.settings : {},
      plan: usage.plan,
      user,
      projects: projectList.map(project => ({
        projectId: project.project_id,
        name: project.name,
        summary: clean(project.summary, 1200),
        updatedAt: project.updated_at
      })),
      projectContext: projectContext?.project ? {
        project: projectContext.project,
        memories: projectContext.memories
      } : null,
      businessContext
    }));

    let savedProject = null;
    const artifact = result?.artifact;
    if (memoryAvailable && artifact && typeof artifact === "object") {
      try {
        const title = clean(artifact.title, 180) || "Untitled project";
        const summary = safeProjectSummary(result);
        const existing = selectedProjectId
          ? projectList.find(project => project.project_id === selectedProjectId)
          : projectList.find(project => String(project.name || "").toLowerCase() === title.toLowerCase());
        const projectId = existing?.project_id || selectedProjectId || `${projectSlug(title)}-${Date.now().toString(36)}`;
        savedProject = await saveProject({
          ownerKey: user.id,
          projectId,
          name: title,
          description: clean(artifact.summary, 1000),
          status: "active",
          summary,
          metadata: {
            artifactType: clean(artifact.type, 40),
            latestFiles: Object.keys(artifact.files || {}).slice(0, 12),
            latestArtifactFiles: (() => {
              const files = artifact.files && typeof artifact.files === "object" ? artifact.files : {};
              const entries = Object.entries(files).slice(0, 8);
              if (!entries.length || entries.some(([name, content]) =>
                !clean(name, 80) || typeof content !== "string" || content.length > 120000
              )) return {};
              const total = entries.reduce((sum, [, content]) => sum + content.length, 0);
              if (total > 240000) return {};
              return Object.fromEntries(entries.map(([name, content]) => [clean(name, 80), content]));
            })(),
            selectedConcept: clean(artifact.selectedConcept, 120)
          }
        });
        if (summary) {
          await addProjectMemory({
            ownerKey: user.id,
            projectId,
            memoryType: "project_progress",
            content: summary,
            source: "assistant",
            importance: 5,
            metadata: { artifactType: clean(artifact.type, 40) }
          });
        }
      } catch (error) {
        memoryAvailable = false;
        console.warn("NexaGPT project memory save unavailable:", error?.message || error);
      }
    }

    return send(res, 200, {
      success: true,
      ...result,
      aiModel: modelTrace.selected,
      aiModelAttempts: modelTrace.attempts,
      project: savedProject ? {
        projectId: savedProject.project_id,
        name: savedProject.name,
        updatedAt: savedProject.updated_at
      } : undefined,
      account: { plan: usage.plan, used: usage.used, limit: usage.limit, remaining: usage.remaining, period: usage.period },
      memory: {
        available: memoryAvailable,
        loadedProject: projectContext?.project?.name || null,
        saved: Boolean(savedProject),
        note: !memoryAvailable
          ? "Project memory could not be reached. This response was not confirmed as saved to persistent memory."
          : savedProject
            ? "The generated project's summary and file list were saved to your account."
            : "No new project artifact was created in this response."
      }
    });
  } catch (error) {
    console.error("NexaGPT brain error:", error);
    return send(res, Number.isInteger(error?.status) ? error.status : 500, {
      success: false,
      error: error?.message || "Unexpected server error."
    });
  }
}
