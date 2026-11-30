#!/usr/bin/env node
import { installSkillSet } from "./install-skills.mjs";
import { managementTools as testRunManagementTools } from "../mcp/jira-mcp/test-runs.js";
import { configureAutoUpdate, previousSkillRoot, acquireUpdateLock, recoverInterruptedUpdate, readUpdateSettings, readUpdateState } from "./auto-update.mjs";
import { codexText, mergeCodexConfig, readCodexConfig, writeCodexConfig } from "./codex-config.mjs";
import { withChecklistPublicationApproval } from "./opencode-checklist-permissions.mjs";

import fs from "node:fs";
import atlassianHttp from "../mcp/atlassian-http.cjs";
import { applyFigmaMode, defaultFigmaMode, isFigmaDesktop } from "./figma-config.mjs";
import path from "node:path";
import process from "node:process";
import readline from "node:readline/promises";
import { spawnSync } from "node:child_process";
import { requiresShell } from "./command-shell.mjs";
import { maestroLocalTools, resolveMaestro, validateMaestro } from "./maestro-config.mjs";
import { appiumLocalTools, resolveAppium, validateAppium } from "./appium-config.mjs";
import { hasPersonalQaReport, usesQaReport, validatePersonalQaReport } from "./qa-report-config.mjs";
import { collectRepositories, normalizeRepositories } from "./repository-config.mjs";
import { validateRepositoryCa } from "./repository-tls.mjs";
import { authenticateMcpClients, codexWriteApprovalMode } from "./client-mcp.mjs";
import {
  assertLocalPath,
  getClaudeConfigFile,
  getCodexConfigFile,
  getConfigDir,
  getConfigFile,
  getInstallHome,
  getOpenCodeConfigFile,
  browserAuthFile,
  launcherFile,
  repoRoot
} from "./paths.mjs";
import {
  connectionList,
  findConnection,
  hasQaTools,
  migrateConfig,
  nextConnectionId,
  serverName,
  usesZephyr
} from "./config-model.mjs";

const SUPPORTED_CLIENTS = new Set(["codex", "claude", "opencode", "generic"]);
const stamp = new Date().toISOString().replace(/[:.]/g, "-");

function parseArgs(argv) {
  const result = {
    clients: null,
    force: false,
    skipDependencies: false,
    noCli: false,
    skipBrowserAuth: false,
    answers: null,
    reuse: false,
    configure: null,
    add: null,
    openCodeFormat: null,
    caFile: null,
    insecureAtlassianTls: null,
    browserMode: null,
    maestroMode: null,
    maestroCommand: null,
    appiumMode: null,
    appiumCommand: null,
    figmaMode: null,
    enableJiraWrites: process.env.TESTDOCS_ENABLE_JIRA_WRITES === "1",
    enableReleaseTestRunWrites: process.env.TESTDOCS_ENABLE_RELEASE_TEST_RUN_WRITES === "1",
    enableTestRunWrites: process.env.TESTDOCS_ENABLE_TEST_RUN_WRITES === "1"
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--clients") result.clients = argv[++index]?.split(",");
    else if (arg === "--answers") result.answers = argv[++index];
    else if (arg === "--reuse") result.reuse = true;
    else if (arg === "--repair-codex") result.repairCodex = true;
    else if (arg === "--auto-update") {
      const value = argv[++index];
      if (!["on", "off"].includes(value)) throw new Error("--auto-update: используйте on или off.");
      result.autoUpdate = value === "on";
    }
    else if (arg === "--update-interval-hours") {
      result.updateIntervalHours = Number(argv[++index]);
      if (!Number.isFinite(result.updateIntervalHours) || result.updateIntervalHours < 0.25 || result.updateIntervalHours > 168) throw new Error("Интервал автообновления: от 0.25 до 168 часов.");
    }
    else if (arg === "--activate-update" && process.env.TESTDOCS_AUTO_UPDATE_INTERNAL === "1") {
      result.activateUpdate = true;
      result.skipDependencies = true;
    }
    else if (arg === "--configure") result.configure = argv[++index];
    else if (arg === "--advanced-repositories") result.advancedRepositories = true;
    else if (arg === "--advanced-postman") result.advancedPostman = true;
    else if (arg === "--add") result.add = argv[++index];
    else if (arg === "--opencode-format") result.openCodeFormat = argv[++index];
    else if (arg === "--figma-mode") result.figmaMode = argv[++index];
    else if (arg === "--browser-mode") result.browserMode = argv[++index];
    else if (arg === "--maestro-mode") result.maestroMode = argv[++index];
    else if (arg === "--maestro-command") result.maestroCommand = argv[++index];
    else if (arg === "--appium-mode") result.appiumMode = argv[++index];
    else if (arg === "--appium-command") result.appiumCommand = argv[++index];
    else if (arg === "--ca-file") result.caFile = argv[++index];
    else if (arg === "--insecure-atlassian-tls") result.insecureAtlassianTls = true;
    else if (arg === "--verify-atlassian-tls") result.insecureAtlassianTls = false;
    else if (arg === "--enable-test-case-writes") result.enableTestCaseWrites = true;
    else if (arg === "--enable-jira-writes") result.enableJiraWrites = true;
    else if (arg === "--enable-release-test-run-writes") result.enableReleaseTestRunWrites = true;
    else if (arg === "--enable-test-run-writes") result.enableTestRunWrites = true;
    else if (arg === "--force") result.force = true;
    else if (arg === "--skip-dependencies") result.skipDependencies = true;
    else if (arg === "--no-cli") result.noCli = true;
    else if (arg === "--skip-browser-auth") result.skipBrowserAuth = true;
    else if (arg === "--help" || arg === "-h") result.help = true;
    else throw new Error(`Неизвестный аргумент: ${arg}`);
  }
  if (argv.includes("--insecure-atlassian-tls") && argv.includes("--verify-atlassian-tls")) {
    throw new Error("Выберите только один TLS-флаг: --insecure-atlassian-tls или --verify-atlassian-tls.");
  }
  return result;
}

function showHelp() {
  console.log(`Использование: npm run setup -- [параметры]

Параметры:
  --clients codex,claude,opencode,generic  Настроить указанные клиенты
  --answers /path/to/answers.json          Взять ответы из JSON без вопросов
  --reuse                                 Применить сохранённые настройки без вопросов
  --repair-codex                          Восстановить регистрации MCP Codex из сохранённых настроек
  --auto-update on|off                     Автообновление всего пакета (по умолчанию on)
  --update-interval-hours 4                Проверять обновления раз в заданное число часов
  --configure jira|confluence|eva|tms|delivery|integrations|repositories|postman-repository|postman|repository-sources|gitlab|figma|browser|maestro|appium|all
                                          Перенастроить только выбранную часть
  --advanced-repositories                 Дополнительные настройки источников: Git, ID, файл и ветка
  --advanced-postman                      Дополнительные настройки Postman: регион и инструменты
  --configure sp-secret                   Задать/заменить/удалить X-Sp-Secret для Jira/Confluence
  --add jira|confluence|eva               Добавить подключение, сохранив существующие
  --opencode-format stable|v2              Явно выбрать формат OpenCode
  --figma-mode browser|desktop|remote|off          Режим Figma MCP без ручной правки JSON
  --browser-mode persistent|extension|off  Режим локального Playwright MCP
  --maestro-mode auto|on|off               Локальный Maestro MCP (по умолчанию auto)
  --maestro-command /absolute/path/maestro Путь к установленному Maestro CLI
  --appium-mode auto|on|off                Подключение установленного Appium MCP
  --appium-command /absolute/path/appium-mcp Путь к CLI appium-mcp
  --ca-file /path/to/ca-bundle.pem         Дополнительные доверенные CA в формате PEM
  --insecure-atlassian-tls                 Временно отключить проверку TLS для Jira/Confluence с Basic/PAT
  --verify-atlassian-tls                   Вернуть проверку TLS для Jira/Confluence с Basic/PAT
  --enable-test-case-writes                Устаревший совместимый флаг; создание и исправление новых кейсов доступны без него
  --enable-jira-writes                     Разрешить создание Bug, публикацию checklist,
                                          Test Run и связанной QA-задачи
                                          для сохранённых Jira-подключений
  --enable-release-test-run-writes         Разрешить только Test Run и связанную QA-задачу
                                          для Jira, выбранной текущим Zephyr
  --enable-test-run-writes                 Создание и управление Test Run в выбранной Zephyr Jira
                                          (включая внутренний API и удаление)
  --skip-dependencies                     Не выполнять npm ci; Confluence всё равно пересобирается
  --no-cli                                Не вызывать CLI клиентов
  --skip-browser-auth                     Не открывать браузер для session-входа
  --force                                 Сделать резервную копию конфликтующих скиллов
  --help                                  Показать справку`);
}

function normalizeClients(values) {
  const clients = (values || []).map((value) => value.trim().toLowerCase()).filter(Boolean);
  for (const client of clients) {
    if (!SUPPORTED_CLIENTS.has(client)) throw new Error(`Неподдерживаемый клиент: ${client}`);
  }
  return [...new Set(clients)];
}

function normalizeOpenCodeFormat(value) {
  if (!value) return null;
  const format = value.trim().toLowerCase();
  if (!["stable", "v2"].includes(format)) {
    throw new Error(`Неподдерживаемый формат OpenCode: ${value}. Используйте stable или v2.`);
  }
  return format;
}

async function ask(question, fallback = "") {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const suffix = fallback ? ` [${fallback}]` : "";
  const answer = (await rl.question(`${question}${suffix}: `)).trim();
  rl.close();
  return answer || fallback;
}

async function askReusable(question, previous = "", initial = "") {
  const keepHint = previous ? " (Enter — оставить текущее значение)" : "";
  return ask(`${question}${keepHint}`, previous || initial);
}

async function confirm(question, fallback = true, { plain = false } = {}) {
  const hint = plain ? (fallback ? "Да/нет, Enter - да" : "да/Нет, Enter - нет") : fallback ? "Y/n" : "y/N";
  const answer = (await ask(`${question} (${hint})`)).toLowerCase();
  if (!answer) return fallback;
  return ["y", "yes", "д", "да"].includes(answer);
}

async function askSecret(question, previous = "") {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    const keepHint = previous ? " (Enter — оставить текущее значение)" : "";
    return (await ask(`${question}${keepHint}`)) || previous;
  }

  const keepHint = previous ? " (Enter — оставить текущее значение)" : "";
  process.stdout.write(`${question}${keepHint}: `);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding("utf8");

  return new Promise((resolve, reject) => {
    let value = "";
    const cleanup = () => {
      process.stdin.off("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
    };
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          cleanup();
          process.stdout.write("\n");
          reject(new Error("Установка отменена."));
          return;
        }
        if (char === "\r" || char === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(value || previous);
          return;
        }
        if (char === "\u007f" || char === "\b") {
          if (value) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (char >= " ") {
          value += char;
          process.stdout.write("*");
        }
      }
    };
    process.stdin.on("data", onData);
  });
}

function readExistingConfig() {
  const configFile = getConfigFile();
  if (!fs.existsSync(configFile)) return {};
  try {
    return JSON.parse(fs.readFileSync(configFile, "utf8"));
  } catch {
    throw new Error(`Не удалось прочитать сохранённые настройки: ${configFile}.`);
  }
}

async function chooseClients(args) {
  if (args.clients) return normalizeClients(args.clients);
  const value = await ask(
    "Клиенты: 1 — Codex, 2 — Claude Code, 3 — OpenCode, 4 — все, 5 — generic",
    "4"
  );
  const mapping = {
    "1": ["codex"],
    "2": ["claude"],
    "3": ["opencode"],
    "4": ["codex", "claude", "opencode", "generic"],
    "5": ["generic"]
  };
  return mapping[value] || normalizeClients(value.split(","));
}

async function collectSpSecret(label, previous = "") {
  const value = await askSecret(`X-Sp-Secret для ${label} (необязательно; '-' — удалить)`, previous);
  return atlassianHttp.validateSpSecret(value === "-" ? "" : value);
}

async function collectJira(previous = {}, id = "jira-main") {
  const enabled = await confirm("Подключить Jira", previous.enabled ?? true);
  if (!enabled) return { ...previous, id, enabled: false };

  const profile = await ask(
    "Jira: 1 — Cloud, 2 — Server/DC с PAT, 3 — логин и пароль, 4 — вход через браузер/SSO/2FA",
    previous.profile || "3"
  );
  const presets = {
    "1": { profile: "1", authMode: "basic", apiVersion: "3" },
    "2": { profile: "2", authMode: "bearer", apiVersion: "2" },
    "3": { profile: "3", authMode: "basic", apiVersion: "2" },
    "4": { profile: "4", authMode: "browser_session", apiVersion: "2" }
  };
  const preset = presets[profile] || presets["3"];
  const url = (await askReusable(
    "Адрес Jira без завершающего слеша",
    previous.url || "",
    "https://jira.company.example"
  )).replace(/\/+$/, "");
  const previousDefaultTemplate = previous.url
    ? `${String(previous.url).replace(/\/+$/, "")}/secure/Tests.jspa#/testCase/{key}`
    : null;
  const testCaseUrlTemplate = !previous.testCaseUrlTemplate || previous.testCaseUrlTemplate === previousDefaultTemplate
    ? `${url}/secure/Tests.jspa#/testCase/{key}`
    : previous.testCaseUrlTemplate;
  const spSecret = await collectSpSecret(`Jira ${id}`, previous.url === url ? previous.spSecret || "" : "");
  if (preset.authMode === "browser_session") {
    return {
      id,
      enabled: true,
      ...preset,
      url,
      username: "",
      secret: "",
      testCaseUrlTemplate,
      spSecret,
      insecureTls: false
    };
  }
  const username = preset.authMode === "bearer"
    ? ""
    : await askReusable("Логин или email Jira", previous.username || "");
  const previousSecret = previous.profile === preset.profile ? previous.secret || "" : "";
  const secret = await askSecret(
    preset.authMode === "bearer" ? "PAT Jira" : profile === "1" ? "API-токен Jira" : "Пароль Jira",
    previousSecret
  );
  if (!secret) throw new Error("Не заполнены учётные данные Jira.");

  return {
    id,
    enabled: true,
    ...preset,
    url,
    username,
    secret,
    testCaseUrlTemplate,
    spSecret,
    insecureTls: previous.insecureTls === true
  };
}

async function collectConfluence(previous = {}, id = "confluence-main") {
  const enabled = await confirm("Подключить Confluence", previous.enabled ?? true);
  if (!enabled) return { ...previous, id, enabled: false };

  const profile = await ask(
    "Confluence: 1 — Cloud, 2 — Server/DC с PAT, 3 — логин и пароль, 4 — вход через браузер/SSO/2FA",
    previous.profile || "3"
  );
  const authMode = profile === "2" ? "bearer" : profile === "4" ? "browser_session" : "basic";
  const baseUrl = (await askReusable(
    "Адрес Confluence без завершающего слеша",
    previous.baseUrl || "",
    "https://confluence.company.example"
  )).replace(/\/+$/, "");
  const spSecret = await collectSpSecret(`Confluence ${id}`, previous.baseUrl === baseUrl ? previous.spSecret || "" : "");
  if (authMode === "browser_session") {
    return {
      id,
      enabled: true,
      profile: "4",
      baseUrl,
      username: "",
      secret: "",
      authMode,
      spSecret,
      insecureTls: false
    };
  }
  const username = authMode === "bearer"
    ? ""
    : await askReusable("Логин или email Confluence", previous.username || "");
  const previousSecret = previous.profile === profile ? previous.secret || "" : "";
  const secret = await askSecret(
    authMode === "bearer" ? "PAT Confluence" : profile === "1" ? "API-токен Confluence" : "Пароль Confluence",
    previousSecret
  );
  if (!secret) throw new Error("Не заполнены учётные данные Confluence.");

  return {
    id,
    enabled: true,
    profile,
    baseUrl,
    username,
    secret,
    authMode,
    spSecret,
    insecureTls: previous.insecureTls === true
  };
}

async function collectEva(previous = {}, id = "eva-main") {
  const enabled = await confirm("Подключить EvaProject и EvaWiki", previous.enabled ?? false);
  if (!enabled) return { ...previous, id, enabled: false };
  const baseUrl = (await askReusable(
    "Единый адрес Eva без завершающего слеша",
    previous.baseUrl || "",
    "https://eva.company.example"
  )).replace(/\/+$/, "");
  const previousSecret = previous.secret || "";
  const secret = (await askSecret("API-токен Eva", previousSecret)).trim();
  if (!secret) throw new Error("Не заполнен API-токен Eva.");
  return { id, enabled: true, baseUrl, authMode: "api_token", secret, insecureTls: false };
}

async function collectQaReport(previous = {}) {
  const enabled = await confirm("Подключить QA Report", previous.enabled ?? false);
  if (!enabled) return { ...previous, enabled: false };
  const baseUrl = (await askReusable(
    "Адрес QA Report",
    previous.baseUrl || "",
    "http://localhost:4173"
  )).replace(/\/+$/, "");
  const settings = { enabled: true, baseUrl };
  const sameSite = previous.baseUrl === baseUrl;
  const token = await askSecret("Личный MCP-токен из профиля QA Report (необязательно, '-' — удалить)", sameSite ? previous.personalToken : "");
  if (!token || token === "-") return settings;
  settings.personalToken = token.trim();
  settings.baseUrl = validatePersonalQaReport(settings);
  settings.allowPersonalWrites = await confirm("Разрешить заполнение выбранных чек-листов личным MCP по запросу", sameSite && previous.allowPersonalWrites === true);
  if (settings.allowPersonalWrites) {
    const fileRoot = await askReusable("Абсолютный путь к папке вложений (необязательно, '-' — удалить)", sameSite ? previous.fileRoot : "");
    if (fileRoot && fileRoot !== "-") settings.fileRoot = fileRoot;
  }
  return settings;
}

function previousMcp(items, provider) {
  return (items || []).find((item) => item.provider === provider) || {};
}

async function collectPostmanMcp(previous = {}, { standalone = false, advanced = false } = {}) {
  if (!standalone && !await confirm("Подключить Postman (личный аккаунт, вход через браузер)", previous.enabled ?? false)) return null;
  let region = "us", mode = "full";
  if (advanced) {
    region = (await ask("Регион аккаунта Postman: 1 - US (вход через браузер), 2 - EU (API key)", previous.region === "eu" ? "2" : "1")) === "2" ? "eu" : "us";
    const modeChoice = await ask(
      "Инструменты Postman: 1 - основной набор, 2 - полный (управление коллекциями), 3 - Code, 4 - Learn",
      ({ full: "2", code: "3", learn: "4" })[previous.mode] || "2"
    );
    mode = ({ "2": "full", "3": "code", "4": "learn" })[modeChoice] || "minimal";
  } else console.log("Postman: личный аккаунт, вход через браузер. Управление коллекциями включено.");
  const entry = {
    id: previous.id || "postman", provider: "postman", enabled: true, kind: "remote", region, mode,
    url: `https://mcp.${region === "eu" ? "eu." : ""}postman.com/${mode === "full" ? "mcp" : mode}`,
    authMode: region === "us" ? "oauth" : "env_header"
  };
  if (region === "eu") {
    entry.envHttpHeaders = { Authorization: previous.envHttpHeaders?.Authorization || "TESTDOCS_POSTMAN_AUTH_HEADER" };
    console.log(`Для Postman EU задайте ${entry.envHttpHeaders.Authorization}='Bearer <API key>' вне репозитория.`);
  }
  return entry;
}

async function collectExternalMcp(config, clients = [], args = {}) {
  const previousItems = config.connections.mcp || [];
  const items = [];

  const figmaPrevious = previousMcp(previousItems, "figma");
  if (await confirm("Настроить чтение макетов Figma", config.figma?.mode ? config.figma.mode !== "off" : figmaPrevious.enabled ?? false)) {
    const mode = await ask("Figma: browser — обычный браузер без Dev Mode; desktop — MCP при доступном платном месте; remote — облачный MCP с OAuth и лимитами", defaultFigmaMode(config.figma || figmaPrevious, clients));
    applyFigmaMode(config, mode);
    items.push(...config.connections.mcp.filter(item => item.provider === "figma"));
  } else {
    config.figma = { mode: "off" };
  }

  const gitlabPrevious = previousMcp(previousItems, "gitlab");
  if (await confirm("Подключить официальный GitLab MCP", gitlabPrevious.enabled ?? false)) {
    const host = (await askReusable(
      "Адрес GitLab без завершающего слеша",
      gitlabPrevious.host || "",
      "https://gitlab.com"
    )).replace(/\/+$/, "");
    const authChoice = await ask("GitLab MCP: 1 - OAuth; 2 - fine-grained PAT с MCP tool Execute (не legacy PAT)", gitlabPrevious.authMode === "env_header" ? "2" : "1");
    if (!["1", "2"].includes(authChoice)) throw new Error("Выберите OAuth или fine-grained PAT для GitLab MCP.");
    const entry = {
      id: "gitlab",
      provider: "gitlab",
      enabled: true,
      kind: "remote",
      host,
      url: `${host}/api/v4/mcp`,
      authMode: authChoice === "2" ? "env_header" : "oauth"
    };
    if (entry.authMode === "env_header") {
      const variable = await ask("Имя переменной с полным Bearer заголовком GitLab MCP", gitlabPrevious.envHttpHeaders?.Authorization || "TESTDOCS_GITLAB_MCP_AUTH_HEADER");
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(variable)) throw new Error("Нужно имя переменной окружения, не токен.");
      entry.envHttpHeaders = { Authorization: variable };
      console.log("Значение Bearer <fine-grained PAT> задаётся вне репозитория; REST PAT с read_api/read_repository не подходит для официального MCP.");
    }
    items.push(entry);
  }

  const postman = await collectPostmanMcp(previousMcp(previousItems, "postman"), { advanced: args.advancedPostman });
  if (postman) items.push(postman);

  const elasticPrevious = previousMcp(previousItems, "elastic");
  if (await confirm("Подключить Elastic Agent Builder MCP для чтения логов", elasticPrevious.enabled ?? false)) {
    const url = (await askReusable(
      "Полный Elastic Agent Builder MCP URL (с учётом Space)",
      elasticPrevious.url || "",
      "https://kibana.company.example/api/agent_builder/mcp"
    )).replace(/\/+$/, "");
    const authChoice = await ask(
      "Elastic auth: 1 — OAuth (поддерживаемый Serverless), 2 — API key через переменную окружения",
      elasticPrevious.authMode === "oauth" ? "1" : "2"
    );
    const authMode = authChoice === "1" ? "oauth" : "env_header";
    const entry = { id: "elastic", provider: "elastic", enabled: true, kind: "remote", url, authMode };
    if (authMode === "env_header") {
      entry.envHttpHeaders = { Authorization: "TESTDOCS_ELASTIC_AUTH_HEADER" };
      console.log("Задайте TESTDOCS_ELASTIC_AUTH_HEADER='ApiKey <encoded key>' вне репозитория.");
    }
    items.push(entry);
  }

  return items;
}

async function collectTms(previousTms = {}, previousQaTools = {}, previousWriteSetting = false, jiraItems = []) {
  const fallback = previousTms.category === "other" ? "2" : previousTms.category === "none" || !jiraItems.length ? "3" : "1";
  const categoryChoice = await ask(
    "TMS: 1 — Zephyr Scale / Test Management for Jira, 2 — другая TMS, 3 — TMS не используется",
    fallback
  );
  const category = categoryChoice === "2" ? "other" : categoryChoice === "3" ? "none" : "zephyr";
  if (category === "none") {
    return { tms: { category: "none", provider: "none" }, qaTools: { enabled: false }, enableQaToolsWrites: false };
  }
  if (category === "zephyr") {
    if (!jiraItems.length) throw new Error("Для Zephyr / Test Management for Jira сначала подключите Jira.");
    let jiraConnectionId = previousTms.jiraConnectionId || jiraItems[0].id;
    if (jiraItems.length > 1) {
      const options = jiraItems.map((item, index) => `${index + 1} — ${item.id} (${item.url})`).join(", ");
      const previousIndex = Math.max(0, jiraItems.findIndex((item) => item.id === jiraConnectionId));
      const selected = await ask(`К какой Jira привязана TMS: ${options}`, String(previousIndex + 1));
      jiraConnectionId = jiraItems[Number(selected) - 1]?.id || jiraConnectionId;
    }
    return {
      tms: { category: "zephyr", provider: "zephyr_scale", jiraConnectionId },
      qaTools: { enabled: false },
      enableQaToolsWrites: false
    };
  }

  const providerChoice = await ask(
    "Другая TMS: 1 — QA Tools (ТестОпс), 2 — другой MCP-провайдер (задел на будущее)",
    previousTms.provider === "custom" ? "2" : "1"
  );
  if (providerChoice === "2") {
    const name = await askReusable("Название TMS-провайдера", previousTms.name || "", "custom-tms");
    return {
      tms: { category: "other", provider: "custom", name, status: "not_configured" },
      qaTools: { enabled: false },
      enableQaToolsWrites: false
    };
  }

  const baseUrl = (await askReusable(
    "Адрес QA Tools (ТестОпс) без завершающего слеша",
    previousQaTools.baseUrl || "",
    "https://qa-tools.company.example"
  )).replace(/\/+$/, "");
  const authChoice = await ask(
    "Авторизация QA Tools: 1 — персональный API-токен (рекомендуется для MCP), 2 — логин и пароль (если инстанс разрешает password grant)",
    previousQaTools.authMode === "password" ? "2" : "1"
  );
  const authMode = authChoice === "2" || authChoice === "password" ? "password" : "api_token";
  const username = authMode === "password"
    ? await askReusable("Логин QA Tools", previousQaTools.username || "")
    : "";
  const previousSecret = previousQaTools.authMode === authMode ? previousQaTools.secret || "" : "";
  const enteredSecret = await askSecret(
    authMode === "password" ? "Пароль QA Tools" : "Персональный API-токен QA Tools",
    previousSecret
  );
  const secret = authMode === "api_token" ? enteredSecret.trim() : enteredSecret;
  if (authMode === "password" && !username) throw new Error("Не заполнен логин QA Tools.");
  if (!secret) throw new Error("Не заполнены учётные данные QA Tools.");
  const enableQaToolsWrites = await confirm(
    "Разрешить изменяющие инструменты QA Tools по явному запросу",
    previousWriteSetting === true
  );
  return {
    tms: { category: "other", provider: "qa_tools" },
    qaTools: { enabled: true, baseUrl, authMode, username, secret, insecureTls: false },
    enableQaToolsWrites
  };
}

function validateAnswers(config) {
  if (!config || typeof config !== "object") throw new Error("Файл ответов должен содержать JSON-объект.");
  config = migrateConfig(config);
  if (config.repositories) config.repositories = normalizeRepositories(config.repositories);
  if (config.browser && (typeof config.browser.enabled !== "boolean" || !["persistent", "extension"].includes(config.browser.mode))) {
    throw new Error("Некорректные настройки browser: enabled boolean, mode persistent|extension.");
  }
  const validateUrl = (value, label) => {
    try {
      const parsed = new URL(value);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("unsupported protocol");
    } catch {
      throw new Error(`${label} должен быть полным HTTP(S)-адресом.`);
    }
  };
  for (const jira of connectionList(config, "jira")) {
    if (!jira.url || !jira.authMode || (jira.authMode !== "browser_session" && !jira.secret)) {
      throw new Error(`Не полностью настроена Jira ${jira.id}.`);
    }
    validateUrl(jira.url, `Адрес Jira ${jira.id}`);
    atlassianHttp.validateSpSecret(jira.spSecret);
    if (jira.testCaseUrlTemplate) {
      if (typeof jira.testCaseUrlTemplate !== "string" || !jira.testCaseUrlTemplate.includes("{key}")) {
        throw new Error(`testCaseUrlTemplate Jira ${jira.id} должен содержать {key}.`);
      }
      validateUrl(
        jira.testCaseUrlTemplate.replaceAll("{key}", "DEMO-T1").replaceAll("{projectKey}", "DEMO"),
        `testCaseUrlTemplate Jira ${jira.id}`
      );
    }
    if (jira.testRunUrlTemplate) {
      if (typeof jira.testRunUrlTemplate !== "string" || !jira.testRunUrlTemplate.includes("{key}")) {
        throw new Error(`testRunUrlTemplate Jira ${jira.id} должен содержать {key}.`);
      }
      validateUrl(
        jira.testRunUrlTemplate.replaceAll("{key}", "DEMO-R1"),
        `testRunUrlTemplate Jira ${jira.id}`
      );
    }
  }
  for (const confluence of connectionList(config, "confluence")) {
    if (!confluence.baseUrl || !confluence.authMode || (confluence.authMode !== "browser_session" && !confluence.secret)) {
      throw new Error(`Не полностью настроен Confluence ${confluence.id}.`);
    }
    validateUrl(confluence.baseUrl, `Адрес Confluence ${confluence.id}`);
    atlassianHttp.validateSpSecret(confluence.spSecret);
  }
  for (const eva of connectionList(config, "eva")) {
    if (!eva.baseUrl || !eva.secret || eva.authMode !== "api_token") {
      throw new Error(`Не полностью настроена Eva ${eva.id}.`);
    }
    validateUrl(eva.baseUrl, `Адрес Eva ${eva.id}`);
  }
  for (const mcp of connectionList(config, "mcp")) {
    if (mcp.kind !== "remote" || !mcp.provider || !mcp.url || (!["oauth", "env_header"].includes(mcp.authMode) && !isFigmaDesktop(mcp))) {
      throw new Error(`Не полностью настроен remote MCP ${mcp.id}.`);
    }
    validateUrl(mcp.url, `Адрес remote MCP ${mcp.id}`);
    if (mcp.authMode === "env_header" && (!mcp.envHttpHeaders || !Object.keys(mcp.envHttpHeaders).length)) {
      throw new Error(`Для remote MCP ${mcp.id} не задана переменная заголовка авторизации.`);
    }
  }
  if (config.qaReport?.enabled) {
    validateUrl(config.qaReport.baseUrl, "qaReport.baseUrl");
    if (hasPersonalQaReport(config)) config.qaReport.baseUrl = validatePersonalQaReport(config.qaReport);
  }
  if (!["zephyr", "other", "none"].includes(config.tms?.category)) {
    throw new Error("Неизвестная категория TMS.");
  }
  if (config.tms.category === "zephyr") {
    if (!findConnection(config, "jira", config.tms.jiraConnectionId)) {
      throw new Error("Zephyr должен ссылаться на существующее подключение Jira.");
    }
  }
  if (hasQaTools(config)) {
    const qaTools = config.qaTools;
    if (!qaTools?.enabled || !qaTools.baseUrl || !qaTools.secret || !["api_token", "password"].includes(qaTools.authMode) || (qaTools.authMode === "password" && !qaTools.username)) {
      throw new Error("В файле ответов не полностью настроен QA Tools (ТестОпс).");
    }
    validateUrl(qaTools.baseUrl, "qaTools.baseUrl");
  }
  return config;
}

async function collectConnectionSet(config, type, collector, mode) {
  config.connections[type] ||= [];
  if (mode === "add") {
    const id = nextConnectionId(config, type);
    config.connections[type].push(await collector({ enabled: true }, id));
    return;
  }
  const enabled = connectionList(config, type);
  if (mode === "configure" && enabled.length > 1) {
    const options = enabled.map((item, index) => `${index + 1} — ${item.id}`).join(", ");
    const selected = await ask(`Какое подключение изменить: ${options}`, "1");
    const target = enabled[Number(selected) - 1] || enabled[0];
    const index = config.connections[type].findIndex((item) => item.id === target.id);
    config.connections[type][index] = await collector(target, target.id);
    return;
  }
  if (mode === "configure" && enabled.length === 1) {
    const index = config.connections[type].findIndex((item) => item.id === enabled[0].id);
    config.connections[type][index] = await collector(enabled[0], enabled[0].id);
    return;
  }
  if (!config.connections[type].length) {
    const first = await collector({ enabled: true }, `${type}-main`);
    config.connections[type] = [first];
  } else {
    const updated = [];
    for (const item of config.connections[type]) updated.push(await collector(item, item.id));
    config.connections[type] = updated;
  }
  while (await confirm(`Добавить ещё одно подключение ${type}`, false)) {
    const id = nextConnectionId(config, type);
    config.connections[type].push(await collector({}, id));
  }
}

async function collectConfig(args, clients, existing = null) {
  if (args.answers) {
    const answers = JSON.parse(fs.readFileSync(path.resolve(args.answers), "utf8"));
    return validateAnswers({ ...answers, clients });
  }

  const previousRaw = existing || readExistingConfig();
  if (args.reuse) {
    if (!Object.keys(previousRaw).length) throw new Error("Сохранённые настройки не найдены; выполните обычный npm run setup.");
    return validateAnswers({ ...migrateConfig(previousRaw), clients });
  }
  const previous = migrateConfig(previousRaw);
  if (args.caFile && ["gitlab", "repository-sources", "repositories"].includes(args.configure)) {
    applyCaFile(previous, args.caFile);
    validateRepositoryCa(previous.caFile);
  }
  previous.clients = clients;
  previous.connections ||= { jira: [], confluence: [], eva: [], mcp: [] };
  previous.connections.mcp ||= [];
  console.log("\nСекреты вводятся скрыто и сохраняются вне репозитория.\n");
  const target = args.add || args.configure || "all";
  if (args.add && !["jira", "confluence", "eva"].includes(args.add)) {
    throw new Error("--add поддерживает jira, confluence или eva.");
  }
  if (!["jira", "confluence", "eva", "tms", "delivery", "integrations", "repositories", "postman-repository", "postman", "repository-sources", "gitlab", "figma", "browser", "maestro", "appium", "sp-secret", "all"].includes(target)) {
    throw new Error("Неизвестный раздел настройки.");
  }
  if (target === "sp-secret") {
    const entries = ["jira", "confluence"].flatMap((service) => connectionList(previous, service)
      .map((entry) => ({ service, entry })));
    if (!entries.length) throw new Error("Сначала настройте подключение Jira или Confluence.");
    for (const { service, entry } of entries) {
      entry.spSecret = await collectSpSecret(`${service} ${entry.id}`, entry.spSecret || "");
    }
    return validateAnswers(previous);
  }
  const mode = args.add ? "add" : args.configure && args.configure !== "all" ? "configure" : "all";
  const freshFullSetup = target === "all" && !connectionList(previous, "jira").length && !connectionList(previous, "confluence").length && !connectionList(previous, "eva").length;
  if (freshFullSetup) {
    const sourceChoice = await ask(
      "Основная система: 1 — Jira + Confluence, 2 — EvaProject + EvaWiki, 3 — обе, 4 — без интеграций",
      "1"
    );
    if (["1", "3"].includes(sourceChoice)) {
      previous.connections.jira = [await collectJira({ enabled: true }, "jira-main")];
      previous.connections.confluence = [await collectConfluence({ enabled: true }, "confluence-main")];
    }
    if (["2", "3"].includes(sourceChoice)) {
      previous.connections.eva = [await collectEva({ enabled: true }, "eva-main")];
    }
    if (sourceChoice !== "4") {
      while (await confirm("Добавить ещё одну Jira", false)) {
        const id = nextConnectionId(previous, "jira");
        previous.connections.jira.push(await collectJira({}, id));
      }
    }
  } else {
    if (["all", "jira"].includes(target)) await collectConnectionSet(previous, "jira", collectJira, mode);
    if (["all", "eva"].includes(target)) await collectConnectionSet(previous, "eva", collectEva, mode);
    if (["all", "confluence"].includes(target)) await collectConnectionSet(previous, "confluence", collectConfluence, mode);
  }

  if (["all", "jira"].includes(target)) {
    for (const jira of connectionList(previous, "jira")) {
      jira.enableChecklistCommentPublication = await confirm(
        `Разрешить публикацию checklist в ${jira.id} по явному запросу`,
        jira.enableChecklistCommentPublication === true
      );
      jira.enableBugCreation = await confirm(
        `Разрешить создание багов в ${jira.id} по явному запросу`,
        jira.enableBugCreation === true
      );
      jira.enableReleaseTestRunCreation = await confirm(
        `Разрешить создание Test Run и связанной QA-задачи в ${jira.id} по явному запросу`,
        jira.enableReleaseTestRunCreation === true
      );
      if (usesZephyr(previous, jira.id)) {
        jira.enableTestRunManagement = await confirm(
          `Разрешить управление существующими Test Run в ${jira.id}, включая удаление и внутренний API Zephyr`,
          jira.enableTestRunManagement === true
        );
        if (jira.enableTestRunManagement) jira.enableReleaseTestRunCreation = true;
      }
    }
  }

  if (["all", "tms"].includes(target)) {
    Object.assign(previous, await collectTms(
      previous.tms,
      previous.qaTools,
      previous.enableQaToolsWrites,
      connectionList(previous, "jira")
    ));
  }
  if (["all", "delivery"].includes(target)) {
    previous.qaReport = await collectQaReport(previous.qaReport);
    previous.enableQaReportImport = previous.qaReport.enabled
      ? await confirm("Разрешить отдельный импорт нового чек-листа по ссылке в редактор QA Report", previous.enableQaReportImport === true)
      : false;
  }
  if (["all", "integrations"].includes(target)) {
    previous.connections.mcp = await collectExternalMcp(previous, clients, args);
  }
  if (target === "postman") {
    const entry = await collectPostmanMcp(previousMcp(previous.connections.mcp, "postman"), { standalone: true, advanced: args.advancedPostman });
    previous.connections.mcp = [...previous.connections.mcp.filter(item => item.provider !== "postman"), entry];
  }
  if (["all", "integrations", "repositories", "postman-repository", "repository-sources", "gitlab"].includes(target)) {
    previous.repositories = await collectRepositories(previous.repositories, {
      ask, confirm, askSecret,
      saveToken(id, token) {
        const directory = path.join(getConfigDir(), "credentials", "repositories");
        fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
        const file = path.join(directory, `${id}.token`);
        writeAtomic(file, token, 0o600);
        try { fs.chmodSync(file, 0o600); } catch { /* Windows uses ACL. */ }
        return file;
      },
      saveRepositories(repositories) {
        // Finish each server before offering another one. Cancellation of the
        // next entry must not discard credentials that were already entered.
        savePrivateConfig({ ...readExistingConfig(), ...(args.caFile ? { caFile: previous.caFile } : {}), repositories }, false);
      },
      advanced: args.advancedRepositories === true && target !== "gitlab",
      section: target === "postman-repository" ? "postman" : ["repository-sources", "gitlab"].includes(target) ? "sources" : "all"
    });
  }
  if (target === "figma" && !args.figmaMode) {
    const current = previous.figma || previousMcp(previous.connections.mcp, "figma");
    applyFigmaMode(previous, await ask("Figma mode: browser, desktop, remote или off", defaultFigmaMode(current, clients)));
  }
  if (target === "maestro" && !args.maestroMode) {
    previous.maestro = { ...previous.maestro, mode: await ask("Maestro: auto - подключить установленный CLI, on - требовать CLI, off - отключить", previous.maestro?.mode || "auto") };
  }
  if (target === "appium" && !args.appiumMode) {
    previous.appium = { ...previous.appium, mode: await ask("Appium: auto - подключить установленный MCP, on - требовать MCP, off - отключить", previous.appium?.mode || "auto") };
  }
  if (["all", "browser"].includes(target) && !args.browserMode) {
    const mode = await ask("Браузер: persistent — отдельный Chrome с сохранением входа, extension — текущие вкладки через расширение, off — отключить", previous.browser?.enabled ? previous.browser.mode : "off");
    if (!["persistent", "extension", "off"].includes(mode)) throw new Error("Неизвестный режим браузера.");
    previous.browser = { enabled: mode !== "off", mode: mode === "off" ? "persistent" : mode };
  }
  previous.version = 3;
  previous.enableWrites = false;
  delete previous.enableTestCaseCreation;
  return validateAnswers(previous);
}

function applyCaFile(config, value) {
  const supplied = value || config.caFile;
  if (!supplied) {
    delete config.caFile;
    return;
  }
  const caFile = path.resolve(supplied);
  if (!fs.existsSync(caFile) || !fs.statSync(caFile).isFile()) {
    throw new Error(`Не найден CA-файл: ${caFile}`);
  }
  const contents = fs.readFileSync(caFile, "utf8");
  if (!contents.includes("-----BEGIN CERTIFICATE-----")) {
    throw new Error(`CA-файл должен содержать сертификат в формате PEM: ${caFile}`);
  }
  config.caFile = caFile;
}

function writeAtomic(target, text, mode) {
  const physical = fs.existsSync(target) ? fs.realpathSync(target) : target;
  const permissions = mode ?? (fs.existsSync(physical) ? fs.statSync(physical).mode & 0o777 : 0o600);
  const temporary = `${physical}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temporary, text, { mode: permissions });
    fs.renameSync(temporary, physical);
  } finally { fs.rmSync(temporary, { force: true }); }
}

function savePrivateConfig(config, announce = true) {
  const configFile = getConfigFile();
  fs.mkdirSync(path.dirname(configFile), { recursive: true, mode: 0o700 });
  writeAtomic(configFile, `${JSON.stringify(config, null, 2)}\n`, 0o600);
  try { fs.chmodSync(configFile, 0o600); } catch { /* Windows ACL управляется системой. */ }
  if (announce) console.log(`Настройки сохранены: ${configFile}`);
}

function run(command, commandArgs, options = {}) {
  // Windows batch launchers such as npm.cmd must run through cmd.exe. Calling
  // them directly with spawnSync can fail with EINVAL on supported Node.js
  // versions, regardless of whether setup was started from Git Bash or PowerShell.
  const shell = requiresShell(command);
  const result = spawnSync(command, commandArgs, { stdio: "inherit", shell, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Команда завершилась с кодом ${result.status}: ${command}`);
}

function installDependencies(skip, config) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  if (config.browser?.enabled) {
    const browserDir = path.join(repoRoot, "mcp", "browser-mcp");
    if (skip) {
      if (!fs.existsSync(path.join(browserDir, "node_modules", "@playwright", "mcp", "cli.js"))) throw new Error("Playwright MCP не установлен. Повторите без --skip-dependencies.");
    } else {
      run(npm, ["ci"], { cwd: browserDir });
    }
  }
  const jiraDir = path.join(repoRoot, "mcp", "jira-mcp");
  const confluenceDir = path.join(repoRoot, "mcp", "confluence-mcp");
  const qaToolsDir = path.join(repoRoot, "mcp", "qa-tools-mcp");

  if (skip) {
    console.log("Установка зависимостей пропущена.");
    if (connectionList(config, "jira").length || usesQaReport(config)) {
      const jiraSdk = path.join(jiraDir, "node_modules", "@modelcontextprotocol", "sdk", "package.json");
      if (!fs.existsSync(jiraSdk)) {
        throw new Error("Зависимости Jira MCP не установлены. Повторите команду без --skip-dependencies.");
      }
    }
    if (connectionList(config, "confluence").length) {
      const confluenceSdk = path.join(confluenceDir, "node_modules", "@modelcontextprotocol", "sdk", "package.json");
      const typescript = path.join(confluenceDir, "node_modules", ".bin", process.platform === "win32" ? "tsc.cmd" : "tsc");
      if (!fs.existsSync(confluenceSdk) || !fs.existsSync(typescript)) {
        throw new Error("Зависимости Confluence MCP не установлены. Повторите команду без --skip-dependencies.");
      }
    }
    if (hasQaTools(config) || connectionList(config, "eva").length) {
      const qaToolsSdk = path.join(qaToolsDir, "node_modules", "@modelcontextprotocol", "sdk", "package.json");
      if (!fs.existsSync(qaToolsSdk)) {
        throw new Error("Зависимости QA Tools MCP не установлены. Повторите команду без --skip-dependencies.");
      }
    }
    return;
  }
  if (connectionList(config, "jira").length || usesQaReport(config)) {
    console.log("\nУстанавливаю зависимости Jira MCP...");
    run(npm, ["ci"], { cwd: jiraDir });
  }
  if (connectionList(config, "confluence").length) {
    console.log("\nУстанавливаю зависимости Confluence MCP...");
    run(npm, ["ci"], { cwd: confluenceDir });
  }
  if (hasQaTools(config) || connectionList(config, "eva").length) {
    console.log("\nУстанавливаю зависимости MCP proxy для QA Tools / Eva...");
    run(npm, ["ci"], { cwd: qaToolsDir });
  }
}

function buildAdapters(config) {
  if (!connectionList(config, "confluence").length) return;
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const confluenceDir = path.join(repoRoot, "mcp", "confluence-mcp");
  console.log("\nПересобираю Confluence MCP из актуальных исходников...");
  run(npm, ["run", "build"], { cwd: confluenceDir });
}

function backupPath(target) {
  const backup = `${target}.backup-${stamp}`;
  fs.renameSync(target, backup);
  console.warn(`Создана резервная копия: ${backup}`);
}

function pathEntryExists(target) {
  try {
    fs.lstatSync(target);
    return true;
  } catch {
    return false;
  }
}

function installSkills(clients, force, activateUpdate) {
  const home = getInstallHome();
  const options = { previousRepoRoot: process.env.TESTDOCS_PREVIOUS_SKILL_ROOT || previousSkillRoot(), strict: activateUpdate, prune: activateUpdate };
  if (clients.some((client) => ["codex", "opencode", "generic"].includes(client))) {
    installSkillSet({ repoRoot, destinationRoot: assertLocalPath(path.join(home, ".agents", "skills")), storageRoot: path.join(getConfigDir(), "skill-pack"), force, ...options });
  }
  if (clients.includes("claude")) {
    installSkillSet({ repoRoot, destinationRoot: assertLocalPath(path.join(home, ".claude", "skills")), storageRoot: path.join(getConfigDir(), "skill-pack"), force, ...options });
  }
}

function configuredServers(config) {
  const servers = [];
  if (config.maestro?.enabled) servers.push({ name: "testdocs_maestro", service: "maestro", tools: maestroLocalTools });
  if (config.appium?.enabled) servers.push({ name: "testdocs_appium", service: "appium", tools: appiumLocalTools });
  if (config.browser?.enabled) servers.push({ name: "testdocs_browser", service: "browser" });
  const jiraItems = connectionList(config, "jira");
  for (const jira of jiraItems) {
    const tools = [
      "get_issue", "jira_get_bug_create_metadata", "jira_get_work_item_create_metadata",
      "jira_find_assignable_users", "get_transitions", "search_issues"
    ];
    if (jira.enableBugCreation === true) tools.push("jira_create_bug");
    if (jira.enableChecklistCommentPublication === true) tools.push("jira_publish_checklist_comment");
    if (jira.enableReleaseTestRunCreation === true) tools.push("jira_create_qa_work_item");
    if (usesZephyr(config, jira.id)) {
      tools.push(
        "zephyr_get_projects", "zephyr_get_project", "zephyr_search_test_cases",
        "zephyr_get_test_plans", "zephyr_get_test_plan", "zephyr_get_iterations",
        "zephyr_get_test_case", "zephyr_get_test_case_attachments", "zephyr_get_all_test_cases", "zephyr_get_issue_test_cases", "zephyr_get_test_run", "zephyr_list_test_run_folders", "zephyr_search_test_runs", "zephyr_get_test_run_results"
      );
      tools.push("zephyr_create_test_case", "zephyr_update_session_test_case", "zephyr_add_session_step_image");
      if (jira.enableReleaseTestRunCreation === true) tools.push("zephyr_create_test_run", "zephyr_assign_test_run_item");
      if (jira.enableTestRunManagement === true) tools.push(...testRunManagementTools);
    }
    servers.push({ name: serverName("jira", jira.id, jiraItems.length), service: "jira", id: jira.id, tools });
  }
  const confluenceItems = connectionList(config, "confluence");
  for (const item of confluenceItems) {
    servers.push({
      name: serverName("confluence", item.id, confluenceItems.length),
      service: "confluence",
      id: item.id,
      tools: ["search", "get_page", "get_page_as_markdown", "get_space_pages", "get_page_children"]
    });
  }
  const evaItems = connectionList(config, "eva");
  for (const item of evaItems) {
    servers.push({ name: serverName("eva", item.id, evaItems.length), service: "eva", id: item.id });
  }
  if (hasQaTools(config)) servers.push({ name: "testdocs_qa_tools", service: "qa_tools" });
  if (config.qaReport?.enabled && config.enableQaReportImport === true) {
    servers.push({ name: "testdocs_delivery", service: "delivery", tools: ["qa_report_import_checklist"] });
  }
  if (hasPersonalQaReport(config)) servers.push({ name: "testdocs_qa_report", service: "qa_report" });
  for (const item of connectionList(config, "mcp")) {
    servers.push({
      name: `testdocs_${item.id.replace(/-/g, "_")}`,
      kind: "remote",
      url: item.url,
      authMode: item.authMode,
      envHttpHeaders: item.envHttpHeaders || null,
      provider: item.provider
    });
  }
  return servers;
}

function codexServers(config, approvalMode) {
  const result = new Map();
  for (const server of configuredServers(config)) {
    if (result.has(server.name)) throw new Error(`Повторяющееся имя подключения MCP: ${server.name}.`);
    const remote = server.kind === "remote";
    const mobile = ["maestro", "appium"].includes(server.service);
    const personal = server.service === "qa_report";
    result.set(server.name, {
      ...(remote ? { url: server.url } : {
        command: process.execPath,
        args: [launcherFile, server.service, ...(server.id ? [server.id] : [])]
      }),
      enabled: true,
      required: false,
      ...(server.envHttpHeaders && { env_http_headers: server.envHttpHeaders }),
      ...(mobile && { startup_timeout_sec: 60, tool_timeout_sec: 180 }),
      ...(personal && { startup_timeout_sec: 120 }),
      ...(server.tools?.length && { enabled_tools: server.tools }),
      default_tools_approval_mode: remote || mobile || personal ? approvalMode : "approve"
    });
  }
  return result;
}

function readClientHistory(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (error) {
    if (error.code === "ENOENT") return {};
    throw new Error("Не удалось прочитать историю регистраций Testdocs Kit.");
  }
}

function planCodexConfig(config, existing, args) {
  const directory = path.join(getConfigDir(), "client-snippets");
  const historyFile = path.join(directory, "codex-managed.json");
  const history = readClientHistory(historyFile);
  const snippet = readClientHistory(path.join(directory, "generic-mcp.json"));
  const legacy = new Map(Object.entries(snippet.mcpServers ?? {}));
  const snapshot = readCodexConfig(getCodexConfigFile());
  const previous = codexServers(migrateConfig(existing), "prompt");
  const desired = codexServers(config, codexWriteApprovalMode({ noCli: args.noCli || args.repairCodex }));
  const state = readUpdateState();
  const roots = [repoRoot, process.env.TESTDOCS_PREVIOUS_SKILL_ROOT, state.activeRoot, state.previousRoot,
    readUpdateSettings().sourceRoot].filter(Boolean).map((root) => path.resolve(root));
  const refreshTools = !args.repairCodex && (process.env.TESTDOCS_AUTO_UPDATE_INTERNAL !== "1" ||
    args.enableJiraWrites || args.enableReleaseTestRunWrites || args.enableTestRunWrites);
  const refreshHeaders = process.env.TESTDOCS_AUTO_UPDATE_INTERNAL !== "1" && !args.repairCodex && (!args.reuse || args.answers);
  const { next, history: nextHistory, repaired } = mergeCodexConfig(codexText(snapshot), desired, {
    previous, history, legacy, roots, refreshTools, refreshHeaders
  });
  return () => {
    const historyText = `${JSON.stringify(nextHistory, null, 2)}\n`;
    const target = snapshot.target;
    writeCodexConfig(snapshot, next, { backup: `${target}.backup-${stamp}` });
    if (JSON.stringify(history) !== JSON.stringify(nextHistory)) {
      fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
      writeAtomic(historyFile, historyText, 0o600);
    }
    if (repaired) console.log("Удалён проверенный дублирующий блок прежнего установщика. Сохранена резервная копия.");
    console.log(`Codex настроен: ${target}`);
  };
}

function stableMcpServerConfig(service, id) {
  return {
    type: "local",
    command: [process.execPath, launcherFile, service, ...(id ? [id] : [])],
    cwd: repoRoot,
    enabled: true
  };
}

function v2McpServerConfig(service, id) {
  return {
    type: "local",
    command: [process.execPath, launcherFile, service, ...(id ? [id] : [])],
    cwd: repoRoot,
    disabled: false,
    codemode: false
  };
}

function openCodeServerConfig(server, format) {
  if (server.kind !== "remote") {
    return format === "v2"
      ? v2McpServerConfig(server.service, server.id)
      : stableMcpServerConfig(server.service, server.id);
  }
  const value = {
    type: "remote",
    url: server.url,
    ...(format === "v2" ? { disabled: false, codemode: false } : { enabled: true })
  };
  if (server.authMode === "none") value.oauth = false;
  if (server.authMode === "env_header") {
    value.oauth = false;
    value.headers = Object.fromEntries(
      Object.entries(server.envHttpHeaders || {}).map(([key, envName]) => [key, `{env:${envName}}`])
    );
  }
  return value;
}

function openCodeSnippet(config, format) {
  const servers = {};
  const configured = configuredServers(config);
  for (const server of configured) servers[server.name] = openCodeServerConfig(server, format);
  return withChecklistPublicationApproval({
    $schema: "https://opencode.ai/config.json",
    mcp: format === "v2" ? { servers } : servers
  }, format, configured);
}

function writeJsonWithBackup(target, value) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (fs.existsSync(target)) fs.copyFileSync(target, `${target}.backup-${stamp}`);
  writeAtomic(target, `${JSON.stringify(value, null, 2)}\n`);
}

function commandAvailable(command) {
  return spawnSync(command, ["--version"], { stdio: "ignore" }).status === 0;
}

function detectOpenCodeFormat(data, requestedFormat) {
  const explicit = normalizeOpenCodeFormat(
    requestedFormat || process.env.TESTDOCS_OPENCODE_FORMAT
  );
  if (explicit) return explicit;
  if (commandAvailable("opencode2")) return "v2";
  if (commandAvailable("opencode")) return "stable";
  if (data.mcp?.servers) return "v2";
  return "stable";
}

function removeManagedOpenCodePermissions(data) {
  const managedActions = new Set([
    "testdocs_jira_add_comment",
    "testdocs_jira_transition_issue"
  ]);

  if (Array.isArray(data.permissions)) {
    data.permissions = data.permissions.filter((rule) => !managedActions.has(rule?.action));
    if (!data.permissions.length) delete data.permissions;
  }

  if (data.permission && typeof data.permission === "object" && !Array.isArray(data.permission)) {
    for (const action of managedActions) delete data.permission[action];
    if (!Object.keys(data.permission).length) delete data.permission;
  }
}

function ensureSafeFormatMigration(data, format) {
  const isManaged = (name) => /^testdocs_(jira|confluence|eva|figma|gitlab|postman|elastic|browser|maestro|appium)(_|$)/.test(name) || ["testdocs_delivery", "testdocs_qa_tools", "testdocs_qa_report"].includes(name);
  if (format === "stable" && data.mcp?.servers) {
    const foreignServers = Object.keys(data.mcp.servers).filter((name) => !isManaged(name));
    if (foreignServers.length) {
      throw new Error(
        `OpenCode-конфиг содержит V2 MCP-серверы (${foreignServers.join(", ")}). ` +
        "Запустите установщик с --opencode-format v2 или перенесите их вручную."
      );
    }
  }

  if (format === "v2" && data.mcp && !data.mcp.servers) {
    const foreignServers = Object.entries(data.mcp)
      .filter(([name, value]) => !isManaged(name) && value && typeof value === "object" && value.type)
      .map(([name]) => name);
    if (foreignServers.length) {
      throw new Error(
        `OpenCode-конфиг содержит stable MCP-серверы (${foreignServers.join(", ")}). ` +
        "Запустите установщик с --opencode-format stable или перенесите их вручную."
      );
    }
  }
}

function validateOpenCodeConfig(format, noCli) {
  if (noCli) return;
  const command = format === "v2" ? "opencode2" : "opencode";
  if (!commandAvailable(command)) return;
  const result = spawnSync(command, ["debug", "config"], {
    cwd: repoRoot,
    stdio: "ignore"
  });
  if (result.status !== 0) {
    throw new Error(
      `Клиент ${command} отклонил созданный конфиг. Проверьте резервную копию рядом с opencode.json.`
    );
  }
  console.log(`Конфигурация OpenCode проверена командой ${command} debug config.`);
}

function mergeOpenCodeConfig(config, args) {
  const requestedFormat = args.openCodeFormat;
  const target = getOpenCodeConfigFile();
  let data = { $schema: "https://opencode.ai/config.json" };
  if (fs.existsSync(target)) {
    try {
      data = JSON.parse(fs.readFileSync(target, "utf8"));
    } catch {
      if (args.activateUpdate) throw new Error("OpenCode-конфиг требует ручного обновления: JSONC или нестандартный JSON.");
      const format = detectOpenCodeFormat({}, requestedFormat);
      const fallback = path.join(getConfigDir(), "client-snippets", `opencode-${format}.json`);
      writeJsonWithBackup(fallback, openCodeSnippet(config, format));
      console.warn(`OpenCode-конфиг содержит JSONC или нестандартный JSON. Готовый фрагмент: ${fallback}`);
      return;
    }
  }

  const format = detectOpenCodeFormat(data, requestedFormat);
  args.resolvedOpenCodeFormat = format;
  ensureSafeFormatMigration(data, format);
  removeManagedOpenCodePermissions(data);
  data.mcp ||= {};
  const removeManaged = (container) => {
    if (!container || typeof container !== "object") return;
    for (const name of Object.keys(container)) {
      if (/^testdocs_(jira|confluence|eva|figma|gitlab|postman|elastic|browser|maestro|appium)(_|$)/.test(name) || ["testdocs_delivery", "testdocs_qa_tools", "testdocs_qa_report"].includes(name)) {
        delete container[name];
      }
    }
  };
  const configured = configuredServers(config);

  if (format === "stable") {
    if (data.mcp.servers) delete data.mcp.servers;
    removeManaged(data.mcp);
    for (const server of configured) data.mcp[server.name] = openCodeServerConfig(server, format);
  } else {
    data.mcp.servers ||= {};
    removeManaged(data.mcp);
    removeManaged(data.mcp.servers);
    for (const server of configured) data.mcp.servers[server.name] = openCodeServerConfig(server, format);
  }
  data = withChecklistPublicationApproval(data, format, configured);
  writeJsonWithBackup(target, data);
  console.log(`OpenCode настроен (${format}): ${target}`);
  validateOpenCodeConfig(format, args.noCli);
}

function claudeCommands(config) {
  return configuredServers(config).map((server) => {
    if (server.kind === "remote") {
      const headers = Object.entries(server.envHttpHeaders || {})
        .map(([key, envName]) => ` --header ${JSON.stringify(`${key}: \${${envName}}`)}`)
        .join("");
      return `claude mcp add --transport http --scope user ${server.name} ${JSON.stringify(server.url)}${headers}`;
    }
    return `claude mcp add --transport stdio --scope user ${server.name} -- ${JSON.stringify(process.execPath)} ${JSON.stringify(launcherFile)} ${server.service}${server.id ? ` ${server.id}` : ""}`;
  });
}

function configureClaude(config, noCli, activateUpdate) {
  const commandsFile = path.join(getConfigDir(), "client-snippets", "claude-code.txt");
  fs.mkdirSync(path.dirname(commandsFile), { recursive: true });
  fs.writeFileSync(commandsFile, `${claudeCommands(config).join("\n")}\n`, "utf8");

  if (activateUpdate) {
    const target = getClaudeConfigFile();
    const data = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, "utf8")) : {};
    data.mcpServers ||= {};
    for (const name of Object.keys(data.mcpServers)) if (name.startsWith("testdocs_")) delete data.mcpServers[name];
    for (const server of configuredServers(config)) {
      data.mcpServers[server.name] = server.kind === "remote"
        ? { type: "http", url: server.url, ...(server.envHttpHeaders ? {
          headers: Object.fromEntries(Object.entries(server.envHttpHeaders).map(([key, envName]) => [key, `\${${envName}}`]))
        } : {}) }
        : { type: "stdio", command: process.execPath, args: [launcherFile, server.service, ...(server.id ? [server.id] : [])] };
    }
    writeJsonWithBackup(target, data);
    return;
  }

  if (noCli || spawnSync("claude", ["--version"], { stdio: "ignore" }).status !== 0) {
    console.warn(`Claude Code CLI не найден или отключён. Команды сохранены: ${commandsFile}`);
    return;
  }

  for (const server of configuredServers(config)) {
    const current = spawnSync("claude", ["mcp", "get", server.name], { stdio: "ignore" });
    if (current.status === 0) {
      console.log(`Claude Code уже содержит ${server.name}; регистрация пропущена.`);
      continue;
    }
    if (server.kind === "remote" && server.authMode === "env_header") {
      console.warn(`Для ${server.name} с API key выполните команду из ${commandsFile} после задания переменной окружения.`);
      continue;
    }
    const commandArgs = server.kind === "remote"
      ? ["mcp", "add", "--transport", "http", "--scope", "user", server.name, server.url]
      : ["mcp", "add", "--transport", "stdio", "--scope", "user", server.name,
          "--", process.execPath, launcherFile, server.service, ...(server.id ? [server.id] : [])];
    const added = spawnSync("claude", commandArgs, { stdio: "inherit" });
    if (added.status !== 0) console.warn(`Не удалось добавить ${server.name}. Команды сохранены: ${commandsFile}`);
  }
}

function writeGenericSnippet(config) {
  const mcpServers = {};
  for (const server of configuredServers(config)) {
    mcpServers[server.name] = server.kind === "remote"
      ? {
          url: server.url,
          ...(server.envHttpHeaders ? {
            headers: Object.fromEntries(Object.entries(server.envHttpHeaders).map(([key, envName]) => [key, `\${${envName}}`]))
          } : {})
        }
      : {
          command: process.execPath,
          args: [launcherFile, server.service, ...(server.id ? [server.id] : [])]
        };
  }
  const target = path.join(getConfigDir(), "client-snippets", "generic-mcp.json");
  writeJsonWithBackup(target, { mcpServers });
  console.log(`Универсальный MCP-фрагмент: ${target}`);
}

function configureClients(config, clients, args, applyCodex) {
  writeGenericSnippet(config);
  if (!args.activateUpdate) applyCodex?.();
  if (clients.includes("opencode")) mergeOpenCodeConfig(config, args);
  if (clients.includes("claude")) configureClaude(config, args.noCli, args.activateUpdate);
}

function verifyInstallation(args) {
  console.log("\nПроверяю локальный MCP-handshake...");
  const checkArgs = [path.join(repoRoot, "scripts", "check-install.mjs")];
  if (args.noCli) checkArgs.push("--offline-external");
  run(process.execPath, checkArgs, { env: { ...process.env, TESTDOCS_AUTO_UPDATE_INTERNAL: "1" } });
}

function authenticateBrowserSessions(config, args) {
  if (args.noCli || args.skipBrowserAuth) return;
  const entries = ["jira", "confluence"].flatMap((service) =>
    connectionList(config, service)
      .filter((entry) => entry.authMode === "browser_session")
      .map((entry) => ({ service, id: entry.id }))
  );
  for (const { service, id } of entries) {
    console.log(`\nПроверяю браузерную сессию ${service}/${id}...`);
    const result = spawnSync(process.execPath, [browserAuthFile, service, id], {
      cwd: repoRoot,
      stdio: "inherit"
    });
    if (result.status !== 0) {
      console.warn(
        `Браузерная авторизация ${service}/${id} не завершена. Позже выполните: npm run auth -- ${service} ${id}`
      );
    }
  }
}

function authenticateRemoteMcp(config, clients, args) {
  const oauthServers = configuredServers(config).filter(
    (server) => server.kind === "remote" && server.authMode === "oauth" &&
      (!["figma", "postman"].includes(args.configure) || server.provider === args.configure)
  );
  authenticateMcpClients(oauthServers, clients, {
    noCli: args.noCli, skipBrowserAuth: args.skipBrowserAuth,
    openCodeFormat: args.resolvedOpenCodeFormat || args.openCodeFormat || "stable"
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) return showHelp();
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 20) throw new Error(`Требуется Node.js 20 или новее. Найдена версия ${process.version}.`);

  console.log(`Testdocs Kit\nРепозиторий: ${repoRoot}\n`);
  const existing = readExistingConfig();
  if (args.repairCodex) {
    if (!existing.clients?.includes("codex")) throw new Error("В сохранённых настройках Testdocs Kit нет Codex.");
    planCodexConfig(validateAnswers(existing), existing, args)();
    return;
  }
  const repositoriesOnly = ["repositories", "postman-repository", "repository-sources", "gitlab"].includes(args.configure);
  const clients = args.clients
    ? normalizeClients(args.clients)
    : repositoriesOnly && !Array.isArray(existing.clients)
      ? ["generic"]
    : (args.reuse || args.configure || args.add) && Array.isArray(existing.clients)
      ? normalizeClients(existing.clients)
      : await chooseClients(args);
  if (!clients.length) throw new Error("Не выбран ни один клиент.");
  const config = await collectConfig(args, clients, existing);
  if (args.configure === "postman") {
    const applyCodex = clients.includes("codex") ? planCodexConfig(config, existing, args) : null;
    savePrivateConfig(config);
    configureClients(config, clients, args, applyCodex);
    authenticateRemoteMcp(config, clients, args);
    console.log("Настройка Postman сохранена. Завершите вход в выбранном AI-клиенте и перезапустите его, чтобы появились инструменты Postman.");
    console.log(config.repositories?.postman?.enabled
      ? "Репозиторий коллекции уже подключён. Агент получает и отправляет изменения коллекции через Git; локальная коллекция открывается в Postman."
      : "Для общей коллекции подключите её репозиторий отдельно: npm run configure:postman-repository");
    return;
  }
  if (repositoriesOnly) {
    if (args.caFile) {
      applyCaFile(config, args.caFile);
      validateRepositoryCa(config.caFile);
    }
    savePrivateConfig(config);
    console.log(["gitlab", "repository-sources"].includes(args.configure) && !args.advancedRepositories
      ? "Настройка GitLab завершена. Проверить доступ: npm run check:gitlab\nВ задаче можно указать ссылку на любой доступный вам репозиторий, файл или merge request."
      : "Настройки репозиториев сохранены. Проверка: npm run check:repositories -- --show");
    return;
  }
  validateMaestro(config.maestro);
  config.maestro = resolveMaestro({
    ...config.maestro,
    ...(args.maestroMode ? { mode: args.maestroMode } : {}),
    ...(args.maestroCommand ? { command: args.maestroCommand } : {})
  });
  console.log(config.maestro.enabled
    ? "Maestro MCP будет подключён для локальных мобильных проверок. Доступ к устройству проверяется отдельно."
    : config.maestro.mode === "off" ? "Maestro MCP отключён."
      : "Maestro CLI не найден; режим auto сохранён. После установки CLI выполните npm run configure:maestro.");
  validateAppium(config.appium);
  config.appium = resolveAppium({
    ...config.appium,
    ...(args.appiumMode ? { mode: args.appiumMode } : {}),
    ...(args.appiumCommand ? { command: args.appiumCommand } : {})
  });
  console.log(config.appium.enabled
    ? "Appium MCP будет подключён. Сессия и устройство проверяются отдельно."
    : config.appium.mode === "off" ? "Appium MCP отключён."
      : "Appium MCP не найден; режим auto сохранён. После установки appium-mcp выполните npm run configure:appium.");
  if (args.figmaMode) applyFigmaMode(config, args.figmaMode);
  if (args.browserMode) {
    if (!["persistent", "extension", "off"].includes(args.browserMode)) throw new Error("--browser-mode: используйте persistent, extension или off.");
    config.browser = { enabled: args.browserMode !== "off", mode: args.browserMode === "off" ? "persistent" : args.browserMode };
  }
  config.version = 3;
  config.clients = clients;
  config.enableWrites = false;
  delete config.enableTestCaseCreation;
  if (args.enableJiraWrites) {
    const jiraConnections = connectionList(config, "jira");
    if (!jiraConnections.length) {
      throw new Error("Нельзя включить Jira write-инструменты: сохранённые Jira-подключения не найдены.");
    }
    for (const jira of jiraConnections) {
      jira.enableBugCreation = true;
      jira.enableChecklistCommentPublication = true;
      jira.enableReleaseTestRunCreation = true;
    }
    console.log("Разрешены защищённые Jira-инструменты создания Bug, публикации checklist, Test Run и связанной QA-задачи по явному запросу.");
  }
  config.tms ||= { category: "none", provider: "none" };
  if (args.enableReleaseTestRunWrites || args.enableTestRunWrites) {
    if (config.tms.category !== "zephyr" || !config.tms.jiraConnectionId) {
      throw new Error("Нельзя включить Test Run write-tools: Zephyr не выбран или не привязан к Jira.");
    }
    const jira = findConnection(config, "jira", config.tms.jiraConnectionId);
    if (!jira) {
      throw new Error("Нельзя включить Test Run write-tools: выбранное Zephyr Jira-подключение не найдено.");
    }
    jira.enableReleaseTestRunCreation = true;
    if (args.enableTestRunWrites) jira.enableTestRunManagement = true;
    console.log(args.enableTestRunWrites
      ? `Разрешены создание и управление Test Run, включая внутренний API и удаление, для ${jira.id} по явному запросу.`
      : `Разрешены только Test Run и связанная QA-задача для ${jira.id} по явному запросу.`);
  }
  for (const jira of connectionList(config, "jira")) {
    jira.testCaseUrlTemplate ||= `${jira.url}/secure/Tests.jspa#/testCase/{key}`;
    jira.testRunUrlTemplate ||= `${jira.url}/secure/Tests.jspa#/testCycle/{key}`;
  }
  applyCaFile(config, args.caFile);
  if (args.insecureAtlassianTls !== null) {
    const connections = ["jira", "confluence"].flatMap((service) => connectionList(config, service))
      .filter((entry) => ["basic", "bearer"].includes(entry.authMode));
    if (!connections.length) throw new Error("Не найдены включённые Jira/Confluence-подключения с Basic или PAT.");
    for (const entry of connections) entry.insecureTls = args.insecureAtlassianTls;
    console.log(args.insecureAtlassianTls
      ? "Проверка TLS-сертификатов Jira/Confluence с Basic/PAT отключена для диагностики. Возврат: --verify-atlassian-tls."
      : "Проверка TLS-сертификатов Jira/Confluence с Basic/PAT включена.");
  }

  const applyCodex = clients.includes("codex") ? planCodexConfig(config, existing, args) : null;
  savePrivateConfig(config);
  if (!args.activateUpdate) installDependencies(args.skipDependencies, config);
  installSkills(clients, args.force, args.activateUpdate);
  configureClients(config, clients, args, applyCodex);
  // Register independent MCP services before an optional adapter build can fail.
  if (!args.activateUpdate) buildAdapters(config);
  verifyInstallation(args);
  if (args.configure !== "figma") authenticateBrowserSessions(config, args);
  authenticateRemoteMcp(config, clients, args);
  if (args.activateUpdate) applyCodex?.();
  configureAutoUpdate({ enabled: args.autoUpdate, intervalHours: args.updateIntervalHours });
  if (config.figma?.mode === "browser") {
    console.log("Figma через testdocs_browser: Dev Mode и OAuth Figma MCP не нужны. Откройте ссылку на макет через браузер агента и войдите в Figma.\nДоступны видимые данные и снимки; экспорт зависит от прав на файл. Структура слоёв и скрытые свойства не подтверждаются снимком.");
  }
  if (connectionList(config, "mcp").some(isFigmaDesktop)) {
    console.log("Figma Desktop настроена: откройте макет в приложении Figma, включите Dev Mode → Enable desktop MCP server.\nВход используется из приложения Figma; mcp auth не нужен. После перезапуска OpenCode: opencode mcp list.\nНастройка сохранена; доступность приложения и инструментов Figma проверьте в клиенте.");
  }

  const tmsSummary = hasQaTools(config)
    ? "QA Tools подключён через официальный MCP; изменяющие tools требуют отдельного разрешения и явного запроса, удаление скрыто."
    : config.tms.category === "zephyr"
      ? "Создание новых Zephyr/TM4J-кейсов доступно только по явному запросу.\nСуществующий кейс обновляется только по явному запросу после повторного чтения и проверки актуальности proposal."
      : "TMS-интеграция не подключена.";
  console.log(`\nУстановка завершена.
1. Перезапустите выбранный AI-клиент.
2. Проверьте MCP-командой клиента.
3. Выполните пробный запрос из README.md.

${tmsSummary}
Публикация checklist-комментариев Jira, импорт в QA Report и заполнение через личный MCP включаются отдельно.`);
}

let releaseInstallLock;
try {
  if (process.env.TESTDOCS_AUTO_UPDATE_INTERNAL !== "1" && !process.argv.includes("--help") && !process.argv.includes("-h")) {
    releaseInstallLock = acquireUpdateLock();
    if (!releaseInstallLock) throw new Error("Уже выполняется установка или автообновление; повторите позже.");
    recoverInterruptedUpdate();
  }
  await main();
} catch (error) {
  const cancelled = error.code === "ABORT_ERR" || /Aborted with Ctrl\+C|Установка отменена/.test(error.message);
  console.error(cancelled
    ? "\nНастройка отменена. Уже сохранённые подключения GitLab остались доступны."
    : `\nОшибка установки: ${error.message}`);
  process.exitCode = cancelled ? 130 : 1;
} finally { releaseInstallLock?.(); }
