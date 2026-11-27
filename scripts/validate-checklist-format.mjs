#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = [
  path.join(repoRoot, "examples", "workflows", "task-checklist-only.md"),
  path.join(repoRoot, "examples", "workflows", "task-compact-checklist.md")
];
const executionHeader = "||Номер||Проверка||Как проверить||Ожидаемый результат||Фактический результат||Комментарий||Статус||";
const questionSection = "h2. Требует уточнения";
const questionStatus = "{color:#0052cc}*ТРЕБУЕТ УТОЧНЕНИЯ*{color}";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function cells(row) {
  const result = [];
  let current = "";
  for (let index = 1; index < row.length - 1; index += 1) {
    const char = row[index];
    if (char === "[" && row[index - 1] !== "\\") {
      const link = row.slice(index).match(/^\[(?:[^\[\]|\r\n]+\|)?https?:\/\/[^\s\[\]|]+\]/);
      if (link) {
        current += link[0];
        index += link[0].length - 1;
        continue;
      }
    }
    if (char === "{") {
      const code = row.slice(index).match(/^\{code(?::[^}]+)?\}.*?\{code\}/i);
      if (code) {
        current += code[0];
        index += code[0].length - 1;
        continue;
      }
    }
    if (char === "|" && row[index - 1] !== "\\") {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

export function validateChecklist(source, file = "checklist") {
  const lines = source.split(/\r?\n/);
  let inTable = false;
  let inQuestions = false;
  let bodyRows = 0;
  for (const [offset, line] of lines.entries()) {
    if (line.startsWith("h2. ")) inQuestions = line === questionSection;
    if (line === executionHeader) {
      inTable = true;
      continue;
    }
    if (!line.startsWith("|")) {
      inTable = false;
      continue;
    }
    assert(!line.startsWith("||"), `${file}:${offset + 1}: неподдержанный порядок или состав колонок header.`);
    assert(inTable, `${file}:${offset + 1}: строка таблицы без поддержанного header.`);
    assert(line.endsWith("|"), `${file}:${offset + 1}: отсутствует конечный разделитель строки.`);
    const rowCells = cells(line);
    assert(rowCells.length === 7, `${file}:${offset + 1}: ожидалось 7 колонок, получено ${rowCells.length}.`);
    assert(rowCells.every((value) => value !== ""), `${file}:${offset + 1}: пустые ячейки разделяются пробелом.`);
    assert(rowCells.slice(0, 4).every((value) => value.trim() !== ""), `${file}:${offset + 1}: колонки 1–4, включая ожидаемый результат, должны быть заполнены.`);
    if (inQuestions) {
      assert(rowCells[5].trim() !== "", `${file}:${offset + 1}: в комментарии должен быть вопрос по требованию.`);
      assert(rowCells[6].trim() === questionStatus, `${file}:${offset + 1}: ожидается статус ТРЕБУЕТ УТОЧНЕНИЯ.`);
    } else {
      assert(rowCells[4].trim() === "", `${file}:${offset + 1}: Фактический результат (колонка 5) должен быть пустым в плане.`);
      assert(rowCells[6].trim() === "", `${file}:${offset + 1}: Статус (колонка 7) должен быть пустым в плане.`);
    }
    bodyRows += 1;
  }
  assert(lines.includes(executionHeader), `${file}: отсутствует семиколоночный header таблицы.`);
  assert(bodyRows > 0, `${file}: нет строк checklist.`);
  if (file.endsWith("task-compact-checklist.md")) {
    assert(!lines.includes(questionSection), `${file}: компактный fixture не должен содержать искусственный раздел уточнений.`);
    assert((source.match(/^h2\. /gm) || []).length === 1, `${file}: компактный fixture должен содержать один смысловой раздел.`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const targets = process.argv.length > 2 ? process.argv.slice(2) : files;
  for (const file of targets) validateChecklist(fs.readFileSync(file, "utf8"), file);
  console.log(`Jira Wiki checklist format: OK (${targets.length} files)`);
}
