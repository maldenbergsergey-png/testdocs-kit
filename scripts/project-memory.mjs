#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { getDataDir } from "./paths.mjs";
import { projectIdentity, projectPath, projectTaskPath } from "./workspace-paths.mjs";

const kinds = ["link", "rule", "observation", "run"];
const categories = ["general", "knowledge", "design", "api", "environment", "tms", "cases", "bugs", "testing"];
const scopeFields = ["task", "feature", "module", "platform", "environment", "release"];

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

function fields(value, names) {
  ensure(value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).every((name) => names.includes(name)), "Некорректные поля записи памяти проекта.");
}

function short(value, max = 256) {
  ensure(typeof value === "string" && value.trim() && value.length <= max, "Требуется непустой короткий текст.");
  return value.trim();
}

function identifier(value) {
  ensure(typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(value), "Некорректный ID записи.");
  return value;
}

function timestamp(value) {
  ensure(typeof value === "string" && /^\d{4}-\d\d-\d\dT/.test(value) && Number.isFinite(Date.parse(value)), "Укажите время в ISO 8601.");
  return new Date(value).toISOString();
}

function safeUrl(value) {
  const url = new URL(short(value, 2048));
  const secret = /^(?:auth|authorization|code|.*token|.*secret|.*signature|.*password|.*credential|.*api[-_]?key|sig|session(?:id|_id)?)$/i;
  const keys = [...url.searchParams.keys(), ...new URLSearchParams(url.hash.slice(1)).keys()];
  ensure(["http:", "https:"].includes(url.protocol) && !url.username && !url.password && !keys.some((key) => secret.test(key)),
    "Хранить можно только ссылки HTTP(S) без учётных данных.");
  return url.href;
}

function validateRecord(input) {
  const base = ["id", "kind", "category", "title", "summary", "scope", "source"];
  const extra = input?.kind === "link" ? ["url", "check"] : input?.kind === "run" ? ["testedAt", "build", "report"] : [];
  fields(input, [...base, ...extra]);
  const { kind, category } = input;
  ensure(kinds.includes(kind) && categories.includes(category), "Укажите допустимый тип и категорию записи.");
  fields(input.scope, kind === "run" ? scopeFields : scopeFields.slice(1));
  const scope = Object.fromEntries(scopeFields.filter((name) => Object.hasOwn(input.scope, name))
    .map((name) => [name, short(input.scope[name])]));
  fields(input.source, ["type", "ref"]);
  const { type } = input.source;
  const authorities = kind === "rule" || kind === "link" ? ["user", "project"] : ["user", "project", "task", "run"];
  ensure(authorities.includes(type), "Источник не подтверждает этот тип записи.");
  const ref = short(input.source.ref, 2048);
  const record = {
    id: identifier(input.id), kind, category, title: short(input.title, 160), scope,
    source: { type, ref: /^https?:/i.test(ref) ? safeUrl(ref) : ref }
  };
  if (kind !== "link" || input.summary !== undefined) record.summary = short(input.summary, 600);
  if (kind === "link") {
    record.url = safeUrl(input.url);
    if (input.check !== undefined) {
      fields(input.check, ["status", "at"]);
      ensure(["available", "missing", "access-required", "temporary-error", "unavailable"].includes(input.check.status), "Некорректный статус ссылки.");
      record.check = { status: input.check.status, at: timestamp(input.check.at) };
    }
  }
  if (kind === "run") {
    ensure(scope.task && category === "testing", "Записи о прогоне нужны задача и категория testing.");
    record.testedAt = timestamp(input.testedAt);
    if (input.build !== undefined) record.build = short(input.build, 128);
    const report = short(input.report, 512);
    const parts = report.split("/");
    ensure(parts.length > 1 && parts[0] === "reports" && parts.every((part) => part && part !== "." && part !== ".." && !/[\\:\u0000-\u001f]/.test(part)),
      "Укажите относительный путь к отчёту в reports/ задачи.");
    record.report = report;
  }
  return record;
}

function recordRoot(dataRoot, identity, kind, id) {
  ensure(kinds.includes(kind), "Неизвестный тип записи.");
  return path.join(projectPath(dataRoot, identity), "memory", kind, identifier(id));
}

function revisions(root) {
  try {
    return fs.readdirSync(root).filter((name) => /^[1-9]\d*\.json$/.test(name))
      .map((name) => Number.parseInt(name, 10)).sort((left, right) => right - left);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return [];
  }
}

function readRevision(root, identity, kind, id, revision) {
  const saved = JSON.parse(fs.readFileSync(path.join(root, revision + ".json"), "utf8"));
  ensure(saved.version === 1 && saved.revision === revision && saved.record?.kind === kind && saved.record.id === id &&
    Object.keys(identity).every((key) => identity[key] === saved.identity?.[key]), "Область или версия сохранённой записи не совпадает с запросом.");
  return { revision, savedAt: timestamp(saved.savedAt), ...validateRecord(saved.record) };
}

function current(root, identity, kind, id) {
  const [revision] = revisions(root);
  return revision === undefined ? null : readRevision(root, identity, kind, id, revision);
}

function assertReport(dataRoot, identity, record) {
  const workspace = projectTaskPath(dataRoot, identity, record.scope.task);
  const metadata = JSON.parse(fs.readFileSync(path.join(workspace, "workspace.json"), "utf8"));
  ensure(metadata?.version === 2 && metadata.task === record.scope.task &&
    Object.keys(identity).every((key) => metadata[key] === identity[key]), "Область отчёта не совпадает с проектом и задачей.");
  const root = path.join(fs.realpathSync(workspace), "reports");
  const report = fs.realpathSync(path.join(workspace, record.report));
  ensure(report.startsWith(root + path.sep) && fs.statSync(report).isFile(), "Отчёт должен находиться в reports/ этой задачи.");
}

function put(input, expected, dataRoot) {
  fields(input, ["identity", "record"]);
  fields(input.identity, ["tracker", "instance", "project"]);
  const identity = projectIdentity(input.identity);
  const record = validateRecord(input.record);
  const root = recordRoot(dataRoot, identity, record.kind, record.id);
  const previous = current(root, identity, record.kind, record.id);
  if (previous) {
    const { revision, savedAt, ...content } = previous;
    if (JSON.stringify(content) === JSON.stringify(record)) return { status: "UNCHANGED", revision };
  }
  ensure((previous?.revision ?? 0) === expected, "Запись изменилась. Перечитайте её перед обновлением.");
  if (record.kind === "run") {
    ensure(!previous, "У прогона неизменяемая запись. Для нового прогона используйте другой ID.");
    assertReport(dataRoot, identity, record);
  }
  const revision = expected + 1;
  const staged = path.join(root, crypto.randomUUID() + ".tmp");
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  try {
    const saved = { version: 1, identity, revision, savedAt: new Date().toISOString(), record };
    fs.writeFileSync(staged, JSON.stringify(saved) + "\n", { mode: 0o600, flag: "wx" });
    try { fs.linkSync(staged, path.join(root, revision + ".json")); }
    catch (error) {
      if (error.code === "EEXIST") throw new Error("Запись обновлена параллельно. Перечитайте её перед повтором.");
      throw error;
    }
  } finally {
    fs.rmSync(staged, { force: true });
  }
  return { status: "SAVED", revision };
}

function match(record, query) {
  const { scope } = record;
  if (query.category && !query.category.includes(record.category)) return 0;
  if (record.kind === "run") {
    if (["platform", "environment", "release"].some((key) => query[key] && query[key] !== scope[key])) return 0;
    if (query.task && query.task === scope.task) return 3;
    if (query.feature && query.feature === scope.feature) return 2;
    if (query.module && query.module === scope.module && !(query.feature && scope.feature)) return 1;
    return 0;
  }
  const matches = query["all-scopes"] || Object.entries(scope).every(([name, value]) => value === query[name]);
  return matches ? 1 + Object.keys(scope).length : 0;
}

function find(identity, query, dataRoot) {
  const hasRunAnchor = query.task || query.feature || query.module;
  ensure(!query.kind?.includes("run") || hasRunAnchor, "Для истории прогонов укажите задачу, фичу или модуль.");
  const selected = query.kind || kinds.filter((kind) => kind !== "run" || hasRunAnchor);
  const entries = [];
  for (const kind of selected) {
    const directory = path.join(projectPath(dataRoot, identity), "memory", kind);
    if (!fs.existsSync(directory)) continue;
    for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!item.isDirectory()) continue;
      const record = current(recordRoot(dataRoot, identity, kind, item.name), identity, kind, item.name);
      if (!record) continue;
      const rank = match(record, query);
      if (rank) entries.push({ rank, record });
    }
  }
  entries.sort((a, b) => b.rank - a.rank ||
    (b.record.testedAt ?? b.record.savedAt).localeCompare(a.record.testedAt ?? a.record.savedAt) ||
    a.record.id.localeCompare(b.record.id));
  return { total: entries.length, entries: entries.slice(query.offset, query.offset + query.limit).map(({ record }) => record) };
}

const option = { type: "string" };
const multiple = { ...option, multiple: true };
const identityOptions = { tracker: option, instance: option, project: option };

function integer(value, min, max) {
  ensure(/^\d+$/.test(value) && Number(value) >= min && Number(value) <= max, "Число вне допустимого диапазона.");
  return Number(value);
}

function cli([command, ...args]) {
  const options = {
    put: { file: option, expect: option },
    find: {
      ...identityOptions, ...Object.fromEntries(scopeFields.map((name) => [name, option])),
      kind: multiple, category: multiple, limit: option, offset: option, "all-scopes": { type: "boolean" }
    },
    history: { ...identityOptions, kind: option, id: option, limit: option, offset: option }
  };
  ensure(Object.hasOwn(options, command), "Использование: project-memory.mjs put|find|history. См. docs/project-memory.md.");
  const { values, tokens } = parseArgs({ args, options: options[command], tokens: true });
  const scalar = tokens.filter((token) => token.kind === "option" && !options[command][token.name].multiple)
    .map((token) => token.name);
  ensure(new Set(scalar).size === scalar.length, "Повторяющийся аргумент памяти проекта.");
  const dataRoot = getDataDir();
  if (command === "put") {
    return put(JSON.parse(fs.readFileSync(short(values.file, 4096), "utf8")), integer(values.expect ?? "0", 0, Number.MAX_SAFE_INTEGER - 1), dataRoot);
  }
  const identity = projectIdentity(values);
  const limit = integer(values.limit ?? "8", 1, 30);
  const offset = integer(values.offset ?? "0", 0, Number.MAX_SAFE_INTEGER - 30);
  if (command === "find") {
    ensure(values.kind?.every((kind) => kinds.includes(kind)) ?? true, "Неизвестный тип записи.");
    ensure(values.category?.every((category) => categories.includes(category)) ?? true, "Неизвестная категория записи.");
    const kindsFilter = values.kind && [...new Set(values.kind)];
    return find(identity, { ...values, kind: kindsFilter, limit, offset }, dataRoot);
  }
  const root = recordRoot(dataRoot, identity, values.kind, values.id);
  const available = revisions(root);
  return {
    total: available.length,
    entries: available.slice(offset, offset + limit).map((revision) => readRevision(root, identity, values.kind, values.id, revision))
  };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.stdout.write(JSON.stringify(cli(process.argv.slice(2))) + "\n"); }
  catch (error) {
    console.error(error instanceof SyntaxError ? "Не удалось прочитать JSON записи памяти." : error.message);
    process.exitCode = 1;
  }
}
