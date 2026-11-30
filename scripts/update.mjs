#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { checkForUpdates, readUpdateState } from "./auto-update.mjs";
import { repoRoot } from "./paths.mjs";

function parseArgs(argv) {
  const supported = new Set(["--enable-test-case-writes", "--enable-jira-writes", "--enable-release-test-run-writes", "--enable-test-run-writes", "--insecure-atlassian-tls", "--verify-atlassian-tls"]);
  const options = { sourceRoot: repoRoot, installArgs: [] };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--auto-update") {
      const value = argv[++index];
      if (!["on", "off"].includes(value)) throw new Error("Используйте --auto-update on или off.");
      options.enabled = value === "on";
    } else if (arg === "--update-interval-hours") {
      const value = Number(argv[++index]);
      if (!Number.isFinite(value) || value < 0.25 || value > 168) throw new Error("Интервал автообновления: от 0.25 до 168 часов.");
      options.intervalHours = value;
    } else if (arg === "--previous-checkout") {
      const value = argv[++index];
      if (!value || value.startsWith("--")) throw new Error("Укажите путь к ранее установленной копии после --previous-checkout.");
      options.previousCheckout = fs.realpathSync(path.resolve(process.env.INIT_CWD || process.cwd(), value));
    } else if (supported.has(arg)) options.installArgs.push(arg);
    else throw new Error(`Неизвестный аргумент: ${arg}`);
  }
  if (argv.includes("--insecure-atlassian-tls") && argv.includes("--verify-atlassian-tls")) {
    throw new Error("Выберите только один TLS-флаг: --insecure-atlassian-tls или --verify-atlassian-tls.");
  }
  return options;
}

try {
  const args = parseArgs(process.argv.slice(2));
  console.log("Обновляю Testdocs Kit с сохранёнными подключениями...");
  const result = await checkForUpdates({ manual: args });
  if (result === "busy") throw new Error("Уже выполняется установка или обновление; повторите позже.");
  if (result === "failed") throw new Error(readUpdateState().message);
  console.log("Обновление завершено. Перезапустите AI-клиент.");
} catch (error) {
  console.error(`Ошибка обновления: ${error.message}`);
  process.exit(1);
}
