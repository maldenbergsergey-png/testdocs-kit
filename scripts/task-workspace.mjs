#!/usr/bin/env node

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { getDataDir } from "./paths.mjs";
import { projectIdentity, projectPath, projectTaskPath, workspaceSegment } from "./workspace-paths.mjs";

function fail(message) {
  console.error(message);
  process.exit(1);
}

function safeSegment(value, label) {
  try { return workspaceSegment(value, label); }
  catch (error) { fail(error.message); }
}

function parseArgs(argv) {
  const result = { command: argv[0], project: "", task: "", json: false };
  const supplied = new Set();
  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (supplied.has(arg)) fail("Повторяющийся аргумент workspace.");
    supplied.add(arg);
    if (arg === "--json") result.json = true;
    else if (["--project", "--task", "--tracker", "--instance"].includes(arg)) {
      const value = argv[++index];
      if (!value || value.startsWith("--")) fail("Укажите значение аргумента workspace.");
      result[arg.slice(2)] = value;
    } else fail("Неизвестный аргумент workspace.");
  }
  return result;
}

function workspacePath(project, task) {
  return path.join(
    getDataDir(),
    "projects",
    safeSegment(project, "project"),
    "tasks",
    safeSegment(task, "task")
  );
}

function show(value, json) {
  process.stdout.write(json ? `${JSON.stringify(value, null, 2)}\n` : `${value.path}\n`);
}

const args = parseArgs(process.argv.slice(2));

if (!args.command || !["init", "path", "list"].includes(args.command)) {
  fail("Использование: task-workspace.mjs init|path|list --project <project> [--tracker <kind> --instance <id>] [--task <task>] [--json]");
}

let identity;
if (args.tracker !== undefined || args.instance !== undefined) {
  try { identity = projectIdentity(args); } catch (error) { fail(error.message); }
}
const dataRoot = getDataDir();
if (args.command === "list") {
  if (!args.project) fail("Для list укажите --project.");
  const root = identity ? projectPath(dataRoot, identity) : path.join(dataRoot, "projects", safeSegment(args.project, "project"));
  const tasksRoot = path.join(root, "tasks");
  const tasks = fs.existsSync(tasksRoot)
    ? fs.readdirSync(tasksRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
    : [];
  show({ path: tasksRoot, tasks }, args.json);
  process.exit(0);
}

if (!args.project || !args.task) fail("Для init/path укажите --project и --task.");
const target = identity ? projectTaskPath(dataRoot, identity, args.task) : workspacePath(args.project, args.task);
const metadataFile = path.join(target, "workspace.json");
let metadata = {};
if (fs.existsSync(metadataFile)) {
  try { metadata = JSON.parse(fs.readFileSync(metadataFile, "utf8")); } catch { fail(`Повреждён ${metadataFile}`); }
  if (identity && (metadata?.version !== 2 || metadata.task !== args.task.trim() ||
      Object.keys(identity).some((key) => metadata[key] !== identity[key]))) {
    fail("Область сохранённого workspace не совпадает с запросом.");
  }
}
if (args.command === "path") {
  if (!fs.existsSync(identity ? metadataFile : target)) fail(`Workspace задачи не найден: ${target}`);
  show({ path: target }, args.json);
  process.exit(0);
}

for (const directory of ["reports", "evidence", "attachments", "requests"]) {
  fs.mkdirSync(path.join(target, directory), { recursive: true, mode: 0o700 });
}
const now = new Date().toISOString();
metadata = {
  version: identity ? 2 : 1,
  ...(identity || { project: args.project.trim() }),
  task: args.task.trim(),
  createdAt: metadata.createdAt || now,
  updatedAt: now
};
const temporary = metadataFile + "." + crypto.randomUUID() + ".tmp";
try {
  fs.writeFileSync(temporary, JSON.stringify(metadata, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  fs.renameSync(temporary, metadataFile);
} finally {
  fs.rmSync(temporary, { force: true });
}
show({ path: target, ...metadata }, args.json);
