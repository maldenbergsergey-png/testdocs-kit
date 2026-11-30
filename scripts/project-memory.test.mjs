import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = (name) => fileURLToPath(new URL(name, import.meta.url));
const jira = { tracker: "jira", instance: "https://jira.example.invalid/tracker", project: "10001" };
const other = { ...jira, instance: "https://other.example.invalid/tracker" };
const date = "2026-11-12T10:00:00.000Z";
const design = {
  id: "profile-ios", kind: "link", category: "design", title: "Профиль iOS",
  scope: { feature: "DEMO-100", platform: "ios" },
  source: { type: "project", ref: "https://wiki.example.invalid/pages/42" },
  url: "https://figma.example.invalid/file/old?node-id=1-2"
};

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "testdocs-project-memory-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const env = { ...process.env, TESTDOCS_DATA_DIR: root };
  const input = path.join(root, "input.json");
  const flags = (identity) => Object.entries(identity).flatMap(([key, value]) => ["--" + key, value]);
  const run = (file, args) => spawnSync(process.execPath, [script(file), ...args], { env, encoding: "utf8" });
  const json = (result) => {
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  const memory = (...args) => run("project-memory.mjs", args);
  return {
    put(identity, record, expected = undefined) {
      fs.writeFileSync(input, JSON.stringify({ identity, record }), { mode: 0o600 });
      return memory("put", "--file", input, ...(expected === undefined ? [] : ["--expect", String(expected)]));
    },
    find: (identity, ...args) => memory("find", ...flags(identity), ...args),
    history: (identity, kind, id) => memory("history", ...flags(identity), "--kind", kind, "--id", id),
    workspace: (command, identity, task) => run("task-workspace.mjs", [command, ...flags(identity), "--task", task, "--json"]),
    json
  };
}

test("the same project and issue IDs on two instances have separate memory and evidence", (t) => {
  const { put, find, workspace, json } = fixture(t);
  const task = "DEMO-123";
  const first = json(workspace("init", jira, task));
  const second = json(workspace("init", other, task));
  const legacy = json(workspace("init", { project: jira.project }, task));
  assert.equal(new Set([first.path, second.path, legacy.path]).size, 3);
  assert.equal(json(workspace("path", { ...jira, instance: jira.instance + "/" }, task)).path, first.path);
  assert.notEqual(workspace("path", { ...jira, project: "10002" }, task).status, 0);
  assert.deepEqual(json(put(jira, design)), { status: "SAVED", revision: 1 });
  assert.deepEqual(json(put(other, { ...design, url: "https://figma.example.invalid/file/other" })), { status: "SAVED", revision: 1 });
  const filter = ["--kind", "link", "--feature", "DEMO-100", "--platform", "ios"];
  assert.equal(json(find(jira, ...filter)).entries[0].url, design.url);
  assert.equal(json(find(other, ...filter)).entries[0].url, "https://figma.example.invalid/file/other");
  assert.deepEqual(json(find({ ...jira, project: "10002" }, ...filter)), { total: 0, entries: [] });
  assert.deepEqual(json(find({ ...jira, tracker: "eva" }, ...filter)), { total: 0, entries: [] });
  assert.notEqual(find({ project: jira.project }, ...filter).status, 0);
});

test("a replacement keeps link history and stale edits cannot overwrite the current revision", (t) => {
  const { put, find, history, json } = fixture(t);
  json(put(jira, design));
  const unavailable = { ...design, check: { status: "access-required", at: date } };
  assert.deepEqual(json(put(jira, unavailable, 1)), { status: "SAVED", revision: 2 });
  const confirmed = { ...design, url: "https://figma.example.invalid/file/new?node-id=3-4" };
  assert.deepEqual(json(put(jira, confirmed, 2)), { status: "SAVED", revision: 3 });
  assert.deepEqual(json(put(jira, confirmed, 2)), { status: "UNCHANGED", revision: 3 });
  assert.match(put(jira, { ...design, title: "Устаревшее изменение" }, 2).stderr, /Перечитайте/);
  const revisions = json(history(jira, "link", design.id)).entries;
  assert.deepEqual(revisions.map(({ revision, url }) => [revision, url]), [[3, confirmed.url], [2, design.url], [1, design.url]]);
  assert.equal(revisions[1].check.status, "access-required");
  assert.equal(json(find(jira, "--feature", "DEMO-100", "--platform", "android")).total, 0);
  assert.equal(json(find(jira, "--kind", "link", "--all-scopes")).entries[0].url, confirmed.url);
  const releaseLink = { ...design, id: "profile-ios-25", scope: { ...design.scope, release: "2.5" } };
  json(put(jira, releaseLink));
  const scoped = ["--kind", "link", "--feature", "DEMO-100", "--platform", "ios"];
  assert.deepEqual(json(find(jira, ...scoped, "--release", "2.5")).entries.map(({ id }) => id), [releaseLink.id, design.id]);
  assert.deepEqual(json(find(jira, ...scoped, "--release", "2.4")).entries.map(({ id }) => id), [design.id]);
});

test("a new task can find concise earlier runs within the confirmed feature", (t) => {
  const { put, find, workspace, json } = fixture(t);
  const run = {
    id: "run-ios-1", kind: "run", category: "testing", title: "Смена телефона", summary: "Повторная отправка SMS давала задержку.",
    scope: { task: "DEMO-123", feature: "DEMO-100", module: "profile", platform: "ios", environment: "stage" },
    source: { type: "task", ref: "DEMO-123" }, testedAt: date, build: "415", report: "reports/run.json"
  };
  const { path: directory } = json(workspace("init", jira, run.scope.task));
  fs.writeFileSync(path.join(directory, run.report), '{"privateDetails":"not indexed"}');
  assert.equal(json(put(jira, run)).status, "SAVED");
  assert.equal(json(put(jira, run)).status, "UNCHANGED");
  assert.notEqual(put(jira, { ...run, summary: "Changed content" }, 1).status, 0);
  assert.notEqual(put(other, run).status, 0);
  const args = ["--kind", "run", "--task", "DEMO-124", "--feature", "DEMO-100", "--platform", "ios", "--environment", "stage"];
  const found = json(find(jira, ...args));
  assert.equal(found.entries[0].report, run.report);
  assert.equal(found.entries[0].scope.task, "DEMO-123");
  assert(!JSON.stringify(found).includes("privateDetails"));
  assert.equal(json(find(jira, ...args, "--offset", "1")).entries.length, 0);
  assert.equal(json(find(jira, "--module", "profile", "--feature", "DEMO-200", "--kind", "run")).total, 0);
  assert.equal(json(find(jira, "--feature", "DEMO-100", "--platform", "android", "--kind", "run")).total, 0);
  assert.notEqual(find(jira, "--kind", "run").status, 0);
});

test("unconfirmed source authority, credentials and escaping report paths are rejected", (t) => {
  const { put, find, json } = fixture(t);
  const note = { id: "sms-stage", kind: "rule", category: "testing", title: "Доставка SMS", summary: "SMS видны в журнале.", scope: {},
    source: { type: "task", ref: "DEMO-123" } };
  assert.notEqual(put(jira, note).status, 0);
  assert.equal(json(put(jira, { ...note, kind: "observation" })).status, "SAVED");
  assert.equal(json(find(jira, "--kind", "rule")).total, 0);
  assert.notEqual(put(jira, { ...design, url: "https://figma.example.invalid/file/a?access_token=example" }).status, 0);
  assert.notEqual(put(jira, { ...note, kind: "run", scope: { task: "DEMO-123" }, testedAt: date, report: "reports/../elsewhere" }).status, 0);
});
