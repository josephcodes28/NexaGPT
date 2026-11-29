import { requireUser } from "./_auth.js";
import { listProjects, loadProjectContext } from "./memory-store.js";
import { send, clean } from "./_shared.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, { success: false, error: "Use GET." });
  }

  try {
    const user = await requireUser(req);
    const projectId = clean(req.query?.projectId, 120);
    if (projectId) {
      const context = await loadProjectContext({ ownerKey: user.id, projectId, limit: 50 });
      if (!context.project) return send(res, 404, { success: false, error: "Project not found." });
      return send(res, 200, { success: true, project: context.project, memories: context.memories });
    }
    const projects = await listProjects({ ownerKey: user.id, limit: 100 });
    return send(res, 200, { success: true, projects });
  } catch (error) {
    console.error("NexaGPT projects API error:", error);
    return send(res, Number.isInteger(error?.status) ? error.status : 500, {
      success: false,
      error: error?.message || "Could not load projects."
    });
  }
}
