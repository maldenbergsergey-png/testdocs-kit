import crypto from "node:crypto";
import path from "node:path";
import { assertLocalPath } from "./paths.mjs";

// Keep existing task paths stable; hash the exact value to distinguish readable slug collisions.
export function workspaceSegment(value, label) {
  const source = String(value || "").trim().normalize("NFKC");
  if (!source) throw new Error(`Укажите ${label}.`);
  const readable = source.toLowerCase().replace(/[^\p{L}\p{N}._-]+/gu, "-")
    .replace(/^-+|-+$/g, "").slice(0, 72);
  const suffix = crypto.createHash("sha256").update(source).digest("hex").slice(0, 8);
  return `${readable || label}-${suffix}`;
}

export function projectIdentity({ tracker, instance, project }) {
  if (!["jira", "eva", "local"].includes(tracker) || typeof instance !== "string" || !instance.trim() ||
      typeof project !== "string" || !project.trim() || project.length > 256) {
    throw new Error("Укажите tracker (jira, eva или local), точный instance и ID проекта.");
  }
  if (tracker === "local") {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(instance)) throw new Error("Укажите явный локальный namespace.");
  } else {
    const url = new URL(instance);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password ||
        url.href.includes("?") || url.href.includes("#")) {
      throw new Error("Instance должен быть базовым URL трекера без credentials, query и fragment.");
    }
    instance = url.href.replace(/\/+$/, "");
  }
  return { tracker, instance, project: project.trim() };
}

export function projectPath(dataRoot, identity) {
  const key = crypto.createHash("sha256").update(JSON.stringify(projectIdentity(identity))).digest("hex");
  return assertLocalPath(path.join(dataRoot, "projects", "by-instance", key));
}

export function projectTaskPath(dataRoot, identity, task) {
  return assertLocalPath(path.join(projectPath(dataRoot, identity), "tasks", workspaceSegment(task, "task")));
}
