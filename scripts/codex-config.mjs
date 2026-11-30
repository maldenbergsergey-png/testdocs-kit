import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { physicalPath } from "./paths.mjs";
import { parseToml, parseTomlAst } from "./vendor/toml.mjs";

const legacyBegin = "# BEGIN testdocs-kit (managed by npm run setup)";
const legacyEnd = "# END testdocs-kit";
const unsafeConfig = "Некорректный TOML Codex. Проверьте config.toml или восстановите его из исправной резервной копии.";
const owners = new Set(["maestro", "appium", "browser", "jira", "confluence", "eva", "delivery", "qa_tools", "qa_report"]);

const digest = (value) => createHash("sha256").update(value).digest("hex");
const keyPath = (key) => key.keys.map((part) => part.name ?? part.value);
const record = (value) => value && typeof value === "object" &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));

export function validateCodexToml(source) {
  try {
    // Diagnostics from either parser can quote TOML values and must stay private.
    const data = parseToml(source, { integersAsBigInt: "asNeeded" });
    const ast = parseTomlAst(source);
    if (data.mcp_servers !== undefined && !record(data.mcp_servers)) throw new Error();
    return { ast, data };
  } catch (error) {
    const line = error.line ?? error.lineNumber;
    const column = error.line === undefined ? error.column + 1 : error.column;
    const location = Number.isInteger(line) && Number.isInteger(column) ? ` Строка ${line}, столбец ${column}.` : "";
    throw new Error(unsafeConfig + location);
  }
}

function tomlString(value) {
  return JSON.stringify(value).replaceAll(String.fromCharCode(0x7f), "\\u007f");
}

function tomlKey(value) {
  return /^[A-Za-z0-9_-]+$/.test(value) ? value : tomlString(value);
}

// Serialize only installer-owned values. User values are left in their original source form.
function tomlValue(value) {
  if (typeof value === "string") return tomlString(value);
  if (Array.isArray(value)) return `[${value.map(tomlValue).join(", ")}]`;
  if (!record(value)) return String(value);
  return `{ ${Object.entries(value).map(([key, entry]) => `${tomlKey(key)} = ${tomlValue(entry)}`).join(", ")} }`;
}

function transport(value) {
  if (!record(value)) return;
  if (typeof value.url === "string" && value.command === undefined && value.args === undefined) return ["remote", value.url];
  if (value.url === undefined && typeof value.command === "string" && Array.isArray(value.args) &&
      value.args.length >= 2 && value.args.length <= 3 && value.args.every((arg) => typeof arg === "string")) {
    return ["local", ...value.args];
  }
}

function identity(value) {
  const coordinates = transport(value);
  return coordinates && digest(JSON.stringify(coordinates));
}

function owned(name, current, { history, previous, roots, legacy }) {
  const coordinates = transport(current);
  if (!coordinates) return false;
  if (Object.hasOwn(history, name) && history[name]?.transport === identity(current)) return true;
  const prior = legacy.get(name);
  if (prior && identity(prior) === identity(current)) return true;
  if (coordinates[0] === "remote") {
    // Legacy installations kept their remote IDs and endpoints in the private config.
    return previous.get(name)?.url === current.url &&
      current.required === false && typeof current.enabled === "boolean" &&
      typeof current.default_tools_approval_mode === "string";
  }
  const [, launcher, service, id] = coordinates;
  const canonical = `testdocs_${service}`;
  return owners.has(service) &&
    (name === canonical || (id && name === `${canonical}_${id.replace(/-/g, "_")}`)) &&
    roots.some((root) => path.normalize(launcher) === path.join(root, "scripts", "launch-mcp.mjs"));
}

function recoverLegacyAppend(source, desired, context) {
  // The affected installer appended one complete, generated block at EOF.
  // Parse both sides independently before removing anything from invalid TOML.
  const starts = [...source.matchAll(/^# BEGIN testdocs-kit \(managed by npm run setup\)\r?$/gm)];
  const start = starts.at(-1)?.index;
  if (start === undefined || !source.trimEnd().endsWith(legacyEnd)) throw new Error(unsafeConfig);
  const original = source.slice(0, start);
  const before = validateCodexToml(original).data.mcp_servers ?? {};
  const tail = validateCodexToml(source.slice(start));
  const comments = tail.ast.comments.map(({ range }) => source.slice(start + range[0], start + range[1]));
  if (comments.length !== 2 || comments[0] !== legacyBegin || comments[1] !== legacyEnd) throw new Error(unsafeConfig);

  const tables = tail.ast.body[0].body;
  if (!tables.length || !tables.every((table) => {
    if (table.type !== "TOMLTable" || table.kind !== "standard") return false;
    const [group, name, ...nested] = keyPath(table.key);
    if (group !== "mcp_servers" || !name || nested.length) return false;
    const value = tail.data.mcp_servers[name];
    const known = desired.get(name) ?? context.previous.get(name);
    if (!known || value.enabled !== true || value.required !== false) return false;
    const coordinates = transport(value);
    const knownTransport = transport(known);
    if (!coordinates || !knownTransport || !isDeepStrictEqual(coordinates.slice(2), knownTransport.slice(2)) ||
        coordinates[0] !== knownTransport[0]) return false;
    if (coordinates[0] === "remote" && value.url !== known.url) return false;
    if (coordinates[0] === "local" && !owned(name, value, context)) return false;
    if (Object.hasOwn(before, name) && !owned(name, before[name], context)) return false;
    // The failing updater always passed --no-cli. A customized trailing block
    // is ambiguous and must be left alone, even if the first definition parses.
    return Object.keys(value).length === Object.keys(known).length &&
      Object.entries(value).every(([key, entry]) =>
        ["url", "command", "args"].includes(key) || isDeepStrictEqual(entry,
          key === "default_tools_approval_mode" && known[key] === "writes" ? "prompt" : known[key]));
  })) throw new Error(unsafeConfig);
  if (!tables.some((table) => Object.hasOwn(before, keyPath(table.key)[1]))) throw new Error(unsafeConfig);
  return original;
}

function indexMcp(ast) {
  const fields = new Map();
  const rows = [];
  let inlineRoot;
  function indexValue(row, prefix) {
    const keys = [...prefix, ...keyPath(row.key)];
    if (keys[0] !== "mcp_servers") return;
    if (keys.length === 1 && row.value.type === "TOMLInlineTable") inlineRoot = row.value;
    if (keys.length >= 2 && prefix.length < 2) {
      rows.push({ name: keys[1], nameKey: row.key.keys[1 - prefix.length], node: row });
    }
    fields.set(JSON.stringify(keys), row.value);
    if (row.value.type === "TOMLInlineTable" && keys.length < 3) {
      for (const child of row.value.body) indexValue(child, keys);
    }
  }
  for (const row of ast.body[0].body) {
    if (row.type === "TOMLKeyValue") {
      indexValue(row, []);
      continue;
    }
    const keys = keyPath(row.key);
    if (keys[0] !== "mcp_servers") continue;
    if (keys.length >= 2) rows.push({ name: keys[1], nameKey: row.key.keys[1], node: row });
    for (const child of row.body) indexValue(child, keys);
  }
  return { fields, rows, inlineRoot };
}

function removeInlineRows(body, removed, edits) {
  let previous;
  for (let index = 0; index < body.length; index++) {
    const row = body[index];
    if (!removed.has(row)) {
      previous = row;
      continue;
    }
    const start = row.range[0];
    while (index + 1 < body.length && removed.has(body[index + 1])) index++;
    const next = body[index + 1];
    if (next) edits.push([start, next.range[0], ""]);
    else edits.push([previous?.range[1] ?? start, body[index].range[1], ""]);
  }
}

function applyEdits(source, edits) {
  for (const [start, end, replacement] of edits.sort((a, b) => b[0] - a[0])) {
    source = source.slice(0, start) + replacement + source.slice(end);
  }
  return source;
}

function addHeaderReference(source, urlNode, value, eol, edits) {
  const row = urlNode.parent;
  const [start] = row.range;
  const key = [...keyPath(row.key).slice(0, -1), "env_http_headers"].map(tomlKey).join(".");
  const rendered = `${key} = ${tomlValue(value)}`;
  const indent = source.slice(source.lastIndexOf("\n", start - 1) + 1, start);
  const separator = row.parent.type === "TOMLInlineTable" ? ", " : eol + indent;
  edits.push([start, start, rendered + separator]);
}

export function mergeCodexConfig(source, desired, context) {
  let document;
  let repaired = false;
  try {
    document = validateCodexToml(source);
  } catch (error) {
    try { source = recoverLegacyAppend(source, desired, context); }
    catch { throw error; }
    document = validateCodexToml(source);
    repaired = true;
  }
  const { ast, data } = document;
  const { mcp_servers: servers = {}, ...foreign } = data;
  const { fields, rows, inlineRoot } = indexMcp(ast);
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const expected = new Map(Object.entries(servers));
  const added = new Map();
  const obsolete = new Set();
  const edits = [];
  const history = Object.create(null);
  const inlineRemovals = new Map();
  const remove = (node) => {
    if (node.parent.type === "TOMLInlineTable") {
      if (!inlineRemovals.has(node.parent)) inlineRemovals.set(node.parent, new Set());
      inlineRemovals.get(node.parent).add(node);
    } else edits.push([...node.range, ""]);
  };

  for (const [name, server] of Object.entries(servers)) {
    if (desired.has(name)) continue;
    if (owned(name, server, context)) {
      obsolete.add(name);
      expected.delete(name);
    }
  }
  for (const [name, defaults] of desired) {
    const tools = defaults.enabled_tools && digest(JSON.stringify(defaults.enabled_tools));
    history[name] = { transport: identity(defaults) };
    const nextTransport = transport(defaults);
    // The first Jira/Confluence/Eva registration may acquire an instance suffix
    // when another connection is added. Move the existing entry with its policy.
    let existingName = name;
    if (!Object.hasOwn(servers, name) && nextTransport[0] === "local") {
      const aliases = [...obsolete].filter((candidate) => {
        const previousTransport = transport(servers[candidate]);
        return previousTransport[0] === "local" &&
          isDeepStrictEqual(previousTransport.slice(2), nextTransport.slice(2));
      });
      if (aliases.length > 1) throw new Error(`Несколько прежних регистраций Codex для MCP ${name}.`);
      if (aliases.length) {
        [existingName] = aliases;
        obsolete.delete(existingName);
        for (const { name: rowName, nameKey } of rows) {
          if (rowName === existingName) edits.push([...nameKey.range, tomlKey(name)]);
        }
      }
    }
    if (!Object.hasOwn(servers, existingName)) {
      if (tools) history[name].tools = tools;
      expected.set(name, defaults);
      added.set(name, defaults);
      continue;
    }
    const current = servers[existingName];
    if (!owned(existingName, current, context)) {
      throw new Error(`Конфликт MCP Codex: имя ${name} уже занято другой регистрацией. Выберите другое имя подключения или переименуйте существующую запись.`);
    }
    const existingTransport = transport(current);
    const previous = context.previous.get(existingName);
    const field = (key) => fields.get(JSON.stringify(["mcp_servers", existingName, key]));
    const replaceHeaders = existingTransport[0] === "remote" && context.refreshHeaders && previous?.url === current.url &&
      isDeepStrictEqual(current.env_http_headers, previous.env_http_headers) &&
      (current.env_http_headers === undefined || field("env_http_headers"));
    if (existingTransport[0] !== nextTransport[0] ||
        (existingTransport[0] === "remote" && current.url !== defaults.url &&
          (["env", "http_headers", "bearer_token_env_var"].some((key) => Object.hasOwn(current, key)) ||
            (Object.hasOwn(current, "env_http_headers") && !replaceHeaders)))) {
      throw new Error(`MCP Codex ${name}: смена транспорта или адреса с настроенной авторизацией требует явной перенастройки записи.`);
    }

    const changes = existingTransport[0] === "remote" ? { url: defaults.url } : { command: defaults.command, args: defaults.args };
    if (replaceHeaders) changes.env_http_headers = defaults.env_http_headers;
    const previousTools = previous?.enabled_tools;
    const savedTools = context.history[existingName]?.tools;
    const currentTools = Array.isArray(current.enabled_tools) && digest(JSON.stringify(current.enabled_tools));
    const usesGeneratedTools = currentTools && (currentTools === savedTools ||
      (!savedTools && isDeepStrictEqual(current.enabled_tools, previousTools)));
    if (usesGeneratedTools && tools && context.refreshTools) {
      changes.enabled_tools = defaults.enabled_tools;
      history[name].tools = tools;
    } else if (savedTools || usesGeneratedTools) {
      history[name].tools = savedTools || currentTools;
    }

    const merged = { ...current };
    for (const [key, value] of Object.entries(changes)) {
      if (isDeepStrictEqual(current[key], value)) continue;
      const node = field(key);
      if (value === undefined) {
        remove(node.parent);
        delete merged[key];
      } else {
        if (node) edits.push([...node.range, tomlValue(value)]);
        else if (key === "env_http_headers") addHeaderReference(source, field("url"), value, eol, edits);
        else throw new Error(`Не удалось безопасно изменить структуру MCP Codex ${name}.`);
        merged[key] = value;
      }
    }
    expected.set(name, merged);
  }

  for (const { name, node } of rows) {
    if (obsolete.has(name)) remove(node);
  }
  for (const [table, removed] of inlineRemovals) removeInlineRows(table.body, removed, edits);
  if (inlineRoot) {
    if (added.size) {
      const separator = inlineRoot.body.length === (inlineRemovals.get(inlineRoot)?.size ?? 0) ? "" : ", ";
      const additions = [...added].map(([name, server]) => `${tomlKey(name)} = ${tomlValue(server)}`).join(", ");
      const end = inlineRoot.range[1] - 1;
      edits.push([end, end, `${separator}${additions} `]);
    }
  }
  let next = applyEdits(source, edits);
  if (!inlineRoot && added.size) {
    const tables = [...added].map(([name, server]) => [
      `[mcp_servers.${tomlKey(name)}]`,
      ...Object.entries(server).map(([key, value]) => `${key} = ${tomlValue(value)}`)
    ].join(eol));
    next += (next ? (next.endsWith(eol) ? eol : eol + eol) : "") + tables.join(eol + eol) + eol;
  }

  const { mcp_servers: result = {}, ...unchanged } = validateCodexToml(next).data;
  if (!isDeepStrictEqual(unchanged, foreign) || Object.keys(result).length !== expected.size ||
      [...expected].some(([name, value]) => !Object.hasOwn(result, name) ||
        !isDeepStrictEqual(result[name], value))) {
    throw new Error("Проверка сохранности настроек MCP Codex не пройдена.");
  }
  return { next, history, repaired };
}

const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export function readCodexConfig(target) {
  let physical;
  try {
    physical = fs.realpathSync(target);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    // A broken symlink must never be replaced by a regular file.
    try { fs.lstatSync(target); } catch (probe) {
      if (probe.code === "ENOENT") return { target, physical: physicalPath(target), hash: null, mode: 0o600, bytes: Buffer.alloc(0) };
      throw probe;
    }
    throw new Error("Ссылка на конфигурацию Codex не указывает на доступный файл.");
  }
  if (!fs.statSync(physical).isFile()) throw new Error("Конфигурация Codex должна быть обычным файлом.");
  const fd = fs.openSync(physical, fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0));
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) throw new Error("Конфигурация Codex должна быть обычным файлом.");
    const bytes = fs.readFileSync(fd);
    return { target, physical, hash: digest(bytes), mode: stat.mode & 0o777, inode: stat.ino, device: stat.dev, bytes };
  } finally {
    fs.closeSync(fd);
  }
}

export function codexText(snapshot) {
  try { return decoder.decode(snapshot.bytes); } catch { throw new Error(unsafeConfig); }
}

export function codexVersion({ physical, hash, mode, inode = null, device = null }) {
  return { physical, hash, mode, inode, device };
}

export function assertCodexUnchanged(snapshot) {
  if (!isDeepStrictEqual(codexVersion(readCodexConfig(snapshot.target)), codexVersion(snapshot))) {
    throw new Error("Конфигурация Codex изменилась во время операции. Повторите после завершения изменений.");
  }
}

// Common commit path for standalone setup, activation and a conditional rollback.
export function writeCodexConfig(snapshot, next, { backup, beforeCommit } = {}) {
  const bytes = Buffer.from(next);
  const { physical, mode } = snapshot;
  assertCodexUnchanged(snapshot);
  if (snapshot.hash === digest(bytes)) return;
  fs.mkdirSync(path.dirname(physical), { recursive: true, mode: 0o700 });
  const temporary = `${physical}.${randomUUID()}.tmp`;
  const fd = fs.openSync(temporary, "wx", mode & 0o600);
  try {
    try {
      fs.writeFileSync(fd, bytes);
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    if (backup && snapshot.hash !== null) fs.writeFileSync(backup, snapshot.bytes, { flag: "wx", mode: 0o600 });
    // Persist the exact version we intend to publish before the atomic rename.
    beforeCommit?.(codexVersion({ ...readCodexConfig(temporary), physical }));
    assertCodexUnchanged(snapshot);
    fs.renameSync(temporary, physical);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}
