import { requireUser } from "../lib/auth.js";
import { send, clean } from "../lib/shared.js";
import { loadProjectContext, saveProject, addProjectMemory, deleteProject } from "../lib/memory-store.js";

const PROJECT_ID = "nexagpt-businessos-profile";

function normalizeProfile(body = {}) {
  const fields = {
    businessName: clean(body.businessName, 160),
    businessType: clean(body.businessType, 160),
    country: clean(body.country, 100),
    currency: clean(body.currency, 12),
    brandLogo: clean(body.brandLogo, 1500000),
    description: clean(body.description, 1200),
    productsServices: clean(body.productsServices, 1600),
    targetCustomers: clean(body.targetCustomers, 1000),
    mainGoal: clean(body.mainGoal, 1000),
    mainChallenge: clean(body.mainChallenge, 1200)
  };
  return fields;
}

export default async function handler(req, res) {
  if (!["GET", "POST", "DELETE"].includes(req.method)) return send(res, 405, { success: false, error: "Use GET, POST or DELETE." });
  try {
    const user = await requireUser(req);
    if (req.method === "GET") {
      const context = await loadProjectContext({ ownerKey: user.id, projectId: PROJECT_ID, limit: 20 });
      return send(res, 200, { success: true, profile: context.project?.metadata?.businessProfile || null, updatedAt: context.project?.updated_at || null });
    }
    if (req.method === "DELETE") {
      const result = await deleteProject({ ownerKey: user.id, projectId: PROJECT_ID });
      return send(res, 200, { success: true, deleted: result.deleted, message: result.deleted ? "Your saved business profile and its BusinessOS profile memories were deleted." : "No saved business profile was found." });
    }
    const profile = normalizeProfile(req.body || {});
    if (profile.brandLogo && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(profile.brandLogo)) {
      return send(res, 400, { success: false, error: "The brand logo image is not in a supported format. Please upload a PNG, JPG or WebP image." });
    }
    if (profile.brandLogo.length > 1500000) {
      return send(res, 400, { success: false, error: "The resized logo is too large. Please choose a smaller image." });
    }
    if (!profile.businessType || !profile.country) {
      return send(res, 400, { success: false, error: "Business type and country are required to save your profile." });
    }
    const saved = await saveProject({
      ownerKey: user.id,
      projectId: PROJECT_ID,
      name: profile.businessName || "My Business",
      description: profile.description || profile.businessType,
      status: "active",
      summary: "BusinessOS profile for " + profile.businessType + " in " + profile.country,
      metadata: { businessProfile: profile }
    });
    await addProjectMemory({
      ownerKey: user.id,
      projectId: PROJECT_ID,
      memoryType: "business_profile",
      content: JSON.stringify(profile),
      source: "user",
      importance: 5,
      metadata: { version: 1 }
    });
    return send(res, 200, { success: true, profile, updatedAt: saved?.updated_at || null });
  } catch (error) {
    console.error("BusinessOS profile error:", error);
    return send(res, Number.isInteger(error?.status) ? error.status : 500, { success: false, error: error?.message || "Business profile request failed." });
  }
}
