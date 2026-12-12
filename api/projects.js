import { requireUser } from "../lib/auth.js";
import { listProjects, loadProjectContext, createAutopilotTask, listAutopilotTasks, updateAutopilotTask } from "../lib/memory-store.js";
import { send, clean } from "../lib/shared.js";

export default async function handler(req, res) {
  try {
    const user = await requireUser(req);
    const resource = clean(req.query?.resource, 40);

    if (resource === "tasks" && req.method === "GET") {
      const tasks = await listAutopilotTasks({ ownerKey: user.id, limit: 100 });
      return send(res, 200, { success: true, tasks });
    }

    if (resource === "tasks" && req.method === "POST") {
      const body = req.body || {};
      const title = clean(body.title, 240);
      if (!title) return send(res, 400, { success: false, error: "A task title is required." });
      const approvalRequired = body.approvalRequired !== false;
      const task = await createAutopilotTask({
        ownerKey: user.id,
        taskId: `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
        title,
        description: clean(body.description, 3000),
        actionType: clean(body.actionType, 60) || "task",
        status: approvalRequired ? "pending_approval" : "planned",
        approvalRequired,
        metadata: body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata) ? body.metadata : {}
      });
      return send(res, 201, { success: true, task, note: "Task saved. No external action has been executed." });
    }

    if (resource === "tasks" && req.method === "PATCH") {
      const body = req.body || {};
      const taskId = clean(body.taskId, 120);
      const status = clean(body.status, 40);
      if (!taskId || !["approved", "cancelled"].includes(status)) {
        return send(res, 400, { success: false, error: "Provide a taskId and status of approved or cancelled." });
      }
      const task = await updateAutopilotTask({ ownerKey: user.id, taskId, status });
      if (!task) return send(res, 404, { success: false, error: "Task not found." });
      return send(res, 200, {
        success: true,
        task,
        note: status === "approved"
          ? "Your approval was recorded. This does not execute the task; a connected and tested action provider is still required."
          : "The task was cancelled. No external action was executed."
      });
    }

    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return send(res, 405, { success: false, error: "Use GET for project retrieval." });
    }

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
