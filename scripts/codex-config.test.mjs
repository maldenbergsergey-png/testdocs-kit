import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { mergeCodexConfig, readCodexConfig, writeCodexConfig } from "./codex-config.mjs";
import { parseToml } from "./vendor/toml.mjs";
import { repoRoot } from "./paths.mjs";

const fixture = fs.readFileSync(new URL("./fixtures/codex-missing-begin.toml", import.meta.url), "utf8");
const legacyBegin = "# BEGIN testdocs-kit (managed by npm run setup)";
const legacyEnd = "# END testdocs-kit";
const foreignUrl = "https://penpot.example.invalid/mcp";
const managedUrl = "https://gitlab.example.invalid/api/v4/mcp";
const name = "testdocs_gitlab_1";
const remote = (url) => ({ url, enabled: true, required: false, default_tools_approval_mode: "prompt" });
const originalServers = new Map([[name, remote(managedUrl)]]);
const installContext = { previous: originalServers, legacy: originalServers, history: {}, roots: [] };

function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "testdocs-codex-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function setup(t, options = {}) {
  const dir = temporary(t);
  const target = path.join(dir, "codex.toml");
  const privateFile = path.join(dir, "private", "config.json");
  const config = {
    version: 3, clients: ["codex"],
    connections: { mcp: [{ id: "gitlab-1", enabled: true, kind: "remote", provider: "gitlab", url: managedUrl, authMode: "oauth" }] },
    tms: { category: "none", provider: "none" }, maestro: { mode: "off" },
    figma: { mode: "off" }, browser: { enabled: false, mode: "persistent" }
  };
  fs.mkdirSync(path.dirname(privateFile));
  fs.writeFileSync(privateFile, JSON.stringify(config));
  const env = {
    ...process.env, TESTDOCS_INSTALL_ROOT: dir, TESTDOCS_CONFIG_DIR: path.dirname(privateFile),
    TESTDOCS_CONFIG_FILE: privateFile, TESTDOCS_CODEX_CONFIG: target,
    TESTDOCS_AUTO_UPDATE_INTERNAL: "", TESTDOCS_AUTO_UPDATE: "0"
  };
  if (options.source !== undefined) fs.writeFileSync(target, options.source);
  return {
    target, dir, privateFile, env, config,
    run: (...args) => spawnSync(process.execPath,
      [path.join(repoRoot, "scripts", "install.mjs"), "--no-cli", "--skip-dependencies", "--skip-browser-auth", ...args],
      { env, encoding: "utf8", timeout: 30000 })
  };
}

test("setup creates valid private TOML and repeated setup/reuse leaves its inode and content unchanged", (t) => {
  const f = setup(t);
  const answers = path.join(f.dir, "fixture-answers.json");
  fs.writeFileSync(answers, JSON.stringify(f.config));
  const attempts = [["--clients", "codex", "--answers", answers], ["--reuse"], ["--reuse"], ["--repair-codex"]];
  let first;
  for (const args of attempts) {
    const result = f.run(...args);
    assert.equal(result.status, 0, result.stderr);
    const current = readCodexConfig(f.target);
    assert.deepEqual(parseToml(current.bytes.toString()).mcp_servers, { [name]: remote(managedUrl) });
    first ??= current;
    assert.equal(current.inode, first.inode);
    assert.deepEqual(current.bytes, first.bytes);
  }
  if (process.platform !== "win32") assert.equal(first.mode, 0o600);
  assert.equal(fs.readdirSync(f.dir).filter((file) => file.startsWith("codex.toml.backup")).length, 0);
});

test("missing, moved and modified block comments preserve settings during setup and reuse", async (t) => {
  const variants = {
    "missing BEGIN": fixture,
    "missing END": legacyBegin + "\n" + fixture.replace(legacyEnd, ""),
    "both missing": fixture.replace(legacyEnd, ""),
    "edited BEGIN and END, CRLF": ("# old start\n" + fixture.replace(legacyEnd, "# old finish")).replaceAll("\n", "\r\n"),
    "foreign tables between markers": legacyBegin + "\n" + fixture,
    "reordered tables": fixture.replace('[mcp_servers.penpot]\nurl = "' + foreignUrl + '"\n', "") +
      '\n[mcp_servers.penpot]\nurl = "' + foreignUrl + '"\n'
  };
  for (const [label, source] of Object.entries(variants)) {
    await t.test(label, (t) => {
      const f = setup(t, { source });
      const first = f.run("--reuse");
      assert.equal(first.status, 0, first.stderr);
      assert.equal(fs.readFileSync(f.target, "utf8"), source);
      const config = JSON.parse(fs.readFileSync(f.privateFile));
      config.connections.mcp.push({ ...config.connections.mcp[0], id: "gitlab-2", url: "https://second.example.invalid/mcp" });
      fs.writeFileSync(f.privateFile, JSON.stringify(config));
      const added = f.run("--reuse");
      assert.equal(added.status, 0, added.stderr);
      const actual = fs.readFileSync(f.target, "utf8");
      assert(actual.startsWith(source));
      if (source.includes("\r\n")) assert(!/(?<!\r)\n/.test(actual));
      const semantic = parseToml(actual);
      assert(semantic.mcp_servers.testdocs_gitlab_2);
      delete semantic.mcp_servers.testdocs_gitlab_2;
      assert.deepEqual(semantic, parseToml(source));
      const backup = fs.readdirSync(f.dir).find((file) => file.startsWith("codex.toml.backup-"));
      assert(backup);
      assert.equal(fs.readFileSync(path.join(f.dir, backup), "utf8"), source);
      if (process.platform !== "win32") {
        assert.equal(fs.statSync(f.target).mode & 0o777, 0o600);
        assert.equal(fs.statSync(path.join(f.dir, backup)).mode & 0o777, 0o600);
      }
    });
  }
});

test("problematic TOML is repaired only for an exact legacy append and diagnostics redact values", async (t) => {
  const block = `\n${legacyBegin}\n\n[mcp_servers.${name}]\nurl = "${managedUrl}"\nenabled = true\nrequired = false\ndefault_tools_approval_mode = "prompt"\n${legacyEnd}\n`;
  for (const [label, source, repaired] of [
    ["legacy duplicate", fixture + block, true],
    ["duplicated entries without evidence", fixture + block.replace(legacyBegin, ""), false],
    ["ambiguous user changes in suffix", fixture + block.replace("enabled = true", "enabled = false"), false],
    ["unrelated duplicate and parser diagnostic with secret", 'token = "fixture-secret"\ntoken = "fixture-secret"\n' + fixture + block, false],
    ["other invalid TOML", fixture + '\n[unterminated \napi_key = "fixture-secret"\n', false]
  ]) {
    await t.test(label, (t) => {
      const f = setup(t, { source });
      const result = f.run("--repair-codex");
      assert.equal(result.status, repaired ? 0 : 1, result.stderr);
      const after = fs.readFileSync(f.target, "utf8");
      if (repaired) assert.deepEqual(parseToml(after), parseToml(fixture));
      else {
        assert.match(result.stderr, /Некорректный TOML Codex/);
        assert(!result.stderr.includes("fixture-secret"));
        assert.equal(after, source);
        assert(!fs.readdirSync(f.dir).some((file) => file.includes(".backup-")));
      }
    });
  }
});

test("quoted and dotted keys, inline tables, nested tables and multiline values remain lossless", async (t) => {
  const localName = "testdocs_browser";
  const previousLauncher = path.join(repoRoot, "scripts", "launch-mcp.mjs");
  const current = { command: "old-node", args: [previousLauncher, "browser"], enabled: false };
  const wanted = { ...current, command: "new-node", enabled: true };
  const desired = new Map([[localName, wanted]]);
  const contexts = { ...installContext, roots: [repoRoot] };
  const fragments = {
    "nested tables": `["mcp_servers".'${localName}'] # retained\ncommand = "old-node"\nargs = [${JSON.stringify(previousLauncher)}, "browser"]\nenabled = false\n\n[mcp_servers.${localName}.env]\nTEXT = """line one\n[mcp_servers.looking_like_a_table]\nline three"""\n\n[[mcp_servers.${localName}.settings]]\nvalue = 42\n`,
    "root dotted keys": `mcp_servers . '${localName}' . command = "old-node"\n"mcp_servers".${localName}.args = [${JSON.stringify(previousLauncher)}, "browser"]\nmcp_servers.${localName}.enabled = false\n`,
    "dotted keys under table": `[mcp_servers]\n${localName}.command = "old-node"\n${localName}.args = [${JSON.stringify(previousLauncher)}, "browser"]\n${localName}.enabled = false\n`,
    "inline server": `[mcp_servers]\n"${localName}" = { command = "old-node", args = [${JSON.stringify(previousLauncher)}, "browser"], enabled = false }\n`,
    "inline root": `mcp_servers = { penpot = { url = "${foreignUrl}" }, '${localName}'.command = "old-node", ${localName}.args = [${JSON.stringify(previousLauncher)}, "browser"], ${localName}.enabled = false }\n`
  };
  for (const [label, source] of Object.entries(fragments)) {
    await t.test(label, () => {
      const next = mergeCodexConfig(source, desired, contexts).next;
      assert.equal(next, source.replace('"old-node"', '"new-node"'));
      const result = parseToml(next).mcp_servers[localName];
      assert.equal(result.enabled, false);
      assert.equal(result.command, "new-node");
      const removed = mergeCodexConfig(next, new Map([["testdocs_added", remote(managedUrl)]]), contexts).next;
      const servers = parseToml(removed).mcp_servers;
      assert(!Object.hasOwn(servers, localName));
      assert.deepEqual(servers.testdocs_added, remote(managedUrl));
      if (label === "inline root") assert.deepEqual(servers.penpot, { url: foreignUrl });
    });
  }
});

test("an obsolete remote is removed only with ownership history; an exact name collision is a safe refusal", (t) => {
  const f = setup(t, { source: fixture });
  assert.equal(f.run("--reuse").status, 0);
  // Private config and the generic snippet no longer contain the old connection.
  f.config.connections.mcp = [];
  fs.writeFileSync(f.privateFile, JSON.stringify(f.config));
  fs.rmSync(path.join(path.dirname(f.privateFile), "client-snippets", "generic-mcp.json"));
  const removed = f.run("--reuse");
  assert.equal(removed.status, 0, removed.stderr);
  const after = parseToml(fs.readFileSync(f.target, "utf8")).mcp_servers;
  assert(!Object.hasOwn(after, name));
  assert.deepEqual(after.testdocs_unrelated, { command: "foreign" });
  assert.deepEqual(after.penpot, { url: foreignUrl });

  const collision = `[mcp_servers.${name}]\ncommand = "foreign"\n`;
  fs.writeFileSync(f.target, collision);
  f.config.connections.mcp.push({ id: "gitlab-1", enabled: true, kind: "remote", provider: "gitlab", url: managedUrl, authMode: "oauth" });
  fs.writeFileSync(f.privateFile, JSON.stringify(f.config));
  const result = f.run("--reuse");
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /Конфликт MCP Codex/);
  assert.equal(fs.readFileSync(f.target, "utf8"), collision);
});

test("adding a second local connection preserves the first server policy when its name changes", () => {
  const launcher = path.join(repoRoot, "scripts", "launch-mcp.mjs");
  const jira = (id) => ({
    command: "node", args: [launcher, "jira", id], enabled: true,
    enabled_tools: ["read", "write"], default_tools_approval_mode: "approve"
  });
  const desired = new Map([["testdocs_jira_jira_main", jira("jira-main")], ["testdocs_jira_jira_other", jira("jira-other")]]);
  const source = `["mcp_servers".'testdocs_jira']
command = "node"
args = [${JSON.stringify(launcher)}, "jira", "jira-main"]
enabled = false
enabled_tools = ["read"]
disabled_tools = ["write"]
default_tools_approval_mode = "prompt"
[mcp_servers.testdocs_jira.env]
EXTRA = "keep"
`;
  const next = mergeCodexConfig(source, desired, { ...installContext, roots: [repoRoot] }).next;
  const servers = parseToml(next).mcp_servers;
  assert(!Object.hasOwn(servers, "testdocs_jira"));
  assert.deepEqual(servers.testdocs_jira_jira_main, parseToml(source).mcp_servers.testdocs_jira);
  assert.deepEqual(servers.testdocs_jira_jira_other, jira("jira-other"));
});

test("explicit remote reconfiguration updates generated headers and never moves custom credentials", () => {
  const newUrl = "https://second.example.invalid/mcp";
  const headers = { "X-Token": "FIXTURE_TOKEN" };
  const desired = new Map([[name, { ...remote(newUrl), env_http_headers: headers }]]);
  const source = `mcp_servers = { ${name}.url = "${managedUrl}", penpot = { url = "${foreignUrl}" } }\n`;
  const context = { ...installContext, refreshHeaders: true };
  const next = mergeCodexConfig(source, desired, context).next;
  const after = parseToml(next);
  assert.deepEqual(after.mcp_servers[name], { url: newUrl, env_http_headers: headers });
  assert.deepEqual(after.mcp_servers.penpot, { url: foreignUrl });
  const restored = mergeCodexConfig(next, originalServers, { ...context, previous: desired, legacy: desired }).next;
  assert.deepEqual(parseToml(restored), parseToml(source));

  const custom = next.replace("FIXTURE_TOKEN", "CUSTOM_TOKEN");
  assert.throws(() => mergeCodexConfig(custom, originalServers, { ...context, previous: desired, legacy: desired }), /авторизацией/);
  assert.throws(() => mergeCodexConfig(next, originalServers, { ...context, previous: desired, legacy: desired, refreshHeaders: false }), /авторизацией/);
});

test("rename failure and an external write before rename leave the latest file untouched", (t) => {
  const dir = temporary(t);
  const target = path.join(dir, "codex.toml");
  const before = 'model = "before"\n';
  fs.writeFileSync(target, before);
  const originalRename = fs.renameSync;
  const snapshot = readCodexConfig(target);
  const mock = t.mock.method(fs, "renameSync", (from, to) => {
    if (to === snapshot.physical) throw new Error("fixture rename failure");
    return originalRename(from, to);
  });
  const backup = `${target}.backup`;
  assert.throws(() => writeCodexConfig(snapshot, 'model = "new"\n', { backup }), /rename failure/);
  assert.equal(fs.readFileSync(target, "utf8"), before);
  assert.equal(fs.readFileSync(backup, "utf8"), before);
  mock.mock.restore();
  assert.throws(() => writeCodexConfig(snapshot, 'model = "new"\n', {
    beforeCommit: () => fs.writeFileSync(target, 'model = "external"\n')
  }), /изменилась/);
  assert.equal(fs.readFileSync(target, "utf8"), 'model = "external"\n');
  assert.deepEqual(fs.readdirSync(dir).sort(), ["codex.toml", "codex.toml.backup"]);
});
