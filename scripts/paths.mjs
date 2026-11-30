import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

export const repoRoot = path.resolve(currentDir, "..");

export function physicalPath(target) {
  try { return fs.realpathSync(target); }
  catch (error) {
    if (error.code !== "ENOENT") throw error;
    const parent = path.dirname(target);
    if (parent === target) throw error;
    let link;
    try { link = fs.readlinkSync(target); }
    catch (probe) { if (!["ENOENT", "EINVAL"].includes(probe.code)) throw probe; }
    if (link) return physicalPath(path.resolve(parent, link));
    return path.join(physicalPath(parent), path.basename(target));
  }
}

export function assertLocalPath(value) {
  const target = path.resolve(value);
  const source = physicalPath(repoRoot);
  for (const location of new Set([target, physicalPath(target)])) {
    for (let current = location; ; current = path.dirname(current)) {
      if (current === source || fs.existsSync(path.join(current, ".git"))) {
        throw new Error(`Выберите путь вне Git-репозитория для локальных данных Testdocs Kit: ${target}`);
      }
      if (current === path.dirname(current)) break;
    }
  }
  return target;
}

export function getInstallHome() {
  return process.env.TESTDOCS_INSTALL_ROOT
    ? path.resolve(process.env.TESTDOCS_INSTALL_ROOT)
    : os.homedir();
}

export function getConfigDir() {
  if (process.env.TESTDOCS_CONFIG_DIR) {
    return assertLocalPath(process.env.TESTDOCS_CONFIG_DIR);
  }

  if (process.env.TESTDOCS_INSTALL_ROOT) {
    return assertLocalPath(path.join(getInstallHome(), ".config", "testdocs-kit"));
  }

  if (process.platform === "win32" && process.env.APPDATA) {
    return assertLocalPath(path.join(process.env.APPDATA, "testdocs-kit"));
  }

  const xdgConfig = process.env.XDG_CONFIG_HOME;
  return assertLocalPath(path.join(xdgConfig || path.join(getInstallHome(), ".config"), "testdocs-kit"));
}

export function getConfigFile() {
  return assertLocalPath(process.env.TESTDOCS_CONFIG_FILE || path.join(getConfigDir(), "config.json"));
}

export function getDataDir() {
  if (process.env.TESTDOCS_DATA_DIR) {
    return assertLocalPath(process.env.TESTDOCS_DATA_DIR);
  }

  if (process.env.TESTDOCS_INSTALL_ROOT) {
    return assertLocalPath(path.join(getInstallHome(), ".local", "share", "testdocs-kit"));
  }

  if (process.platform === "win32" && process.env.LOCALAPPDATA) {
    return assertLocalPath(path.join(process.env.LOCALAPPDATA, "testdocs-kit"));
  }

  const xdgData = process.env.XDG_DATA_HOME;
  return assertLocalPath(path.join(xdgData || path.join(getInstallHome(), ".local", "share"), "testdocs-kit"));
}

export function getSessionFile(service) {
  return assertLocalPath(path.join(getConfigDir(), "sessions", `${service}.json`));
}

export function getCodexConfigFile() {
  return assertLocalPath(process.env.TESTDOCS_CODEX_CONFIG || path.join(getInstallHome(), ".codex", "config.toml"));
}

export function getOpenCodeConfigFile() {
  return assertLocalPath(process.env.TESTDOCS_OPENCODE_CONFIG || path.join(getInstallHome(), ".config", "opencode", "opencode.json"));
}

export function getClaudeConfigFile() {
  return assertLocalPath(path.join(getInstallHome(), ".claude.json"));
}

export const launcherFile = path.join(repoRoot, "scripts", "launch-mcp.mjs");
export const browserAuthFile = path.join(repoRoot, "scripts", "browser-auth.mjs");

export const serviceEntries = {
  browser: path.join(repoRoot, "mcp", "browser-mcp", "node_modules", "@playwright", "mcp", "cli.js"),
  jira: path.join(repoRoot, "mcp", "jira-mcp", "mcp-stdio.js"),
  confluence: path.join(repoRoot, "mcp", "confluence-mcp", "dist", "index.js"),
  delivery: path.join(repoRoot, "mcp", "jira-mcp", "mcp-stdio.js"),
  qa_tools: path.join(repoRoot, "mcp", "qa-tools-mcp", "mcp-stdio.js"),
  eva: path.join(repoRoot, "mcp", "qa-tools-mcp", "eva-mcp-stdio.js")
};
