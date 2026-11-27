import { test } from "node:test";
import assert from "node:assert/strict";
import { validateChecklist } from "./validate-checklist-format.mjs";

const header = "||Номер||Проверка||Как проверить||Ожидаемый результат||Фактический результат||Комментарий||Статус||";
const check = (row) => validateChecklist(`${header}\n${row}`);

test("accepts empty execution cells and a source in column 6", () => {
  check("|1.|Закрытие окна|Нажать крестик|Окно закрыто| | | |");
  check("|1.|Закрытие окна|Нажать крестик|Окно закрыто| |Источник для сверки: checklist из комментария Jira 123| |");
});

test("accepts named source links in a comment without escaping Jira link syntax", () => {
  check('|1.|Закрытие окна|Нажать крестик|Окно закрыто| |[Требования: Окно|https://requirements.example.test/modal#close]| |');
  check('|1.|Закрытие окна|Нажать крестик|Окно закрыто| |[Требования|https://requirements.example.test/modal] и [Макет|https://design.example.test/modal?node-id=1-2]| |');
});

test("source links do not conceal extra cells or an unclosed link", () => {
  assert.throws(() => check('|1.|Закрытие окна|Нажать крестик|Окно закрыто| |[Требования|https://requirements.example.test/modal]|Лишняя колонка| |'), /ожидалось 7 колонок, получено 8/);
  assert.throws(() => check('|1.|Закрытие окна|Нажать крестик|Окно закрыто| |[Требования|https://requirements.example.test/modal| |'), /ожидалось 7 колонок, получено 8/);
});

test("rejects the screenshot failure: extra empty cell before expected result", () => {
  assert.throws(() => check("|1.|Закрытие окна|Нажать крестик| |Окно закрыто| |Источник для сверки: checklist из комментария Jira 123| |"), /ожидалось 7 колонок, получено 8/);
});

test("rejects shifted data even when the row still has seven cells", () => {
  assert.throws(() => check("|1.|Закрытие окна|Нажать крестик| |Окно закрыто| |Источник|"), /колонки 1–4/);
  assert.throws(() => check("|1.|Закрытие окна|Нажать крестик|Окно закрыто|Окно закрыто| | |"), /Фактический результат/);
  assert.throws(() => check("|1.|Закрытие окна|Нажать крестик|Окно закрыто| | |Источник|"), /Статус/);
});

test("rejects reordered headers and missing end delimiter", () => {
  assert.throws(() => validateChecklist(header.replace("Ожидаемый результат||Фактический результат", "Фактический результат||Ожидаемый результат")), /header/);
  assert.throws(() => check("|1.|Закрытие окна|Нажать крестик|Окно закрыто| | | "), /конечный разделитель/);
});

test("accepts escaped pipes", () => {
  check("|1.|Текст|Открыть окно|Отображается A\\|B| | | |");
});

test("preserves pipes inside API code blocks without admitting missing cell spaces", () => {
  check(String.raw`|1.|Отправка значения|Отправить запрос \\ *Запрос* {code:json}{"value":"A||B"}{code}|Значение сохранено| | | |`);
  assert.throws(() => check("|1.|Текст|Открыть окно|Отображается A|| | |"), /пустые ячейки разделяются пробелом/);
});

test("validates the clarification section without requiring an observation", () => {
  const questions = `h2. Требует уточнения\n${header}`;
  const row = String.raw`|1.|Сортировка одинаковых цен|1. Открыть список \\ 2. Выбрать сортировку по цене|Порядок при равных ценах не задан| |При одинаковой цене сортировать по названию или по дате добавления? [Сортировка|https://requirements.example.test/list#sort]|{color:#0052cc}*ТРЕБУЕТ УТОЧНЕНИЯ*{color}|`;
  validateChecklist(`${questions}\n${row}`);
  validateChecklist(`${questions}\n${row.replace("| |При одинаковой", "|Более новый товар показан первым|При одинаковой")}\nh2. Другой раздел\n${header}\n|2.|Закрытие окна|Нажать крестик|Окно закрыто| | | |`);
  assert.throws(() => validateChecklist(`${questions}\n${row.replace(/\|При одинаковой.*?(?=\|\{color)/, "| ")}`), /в комментарии должен быть вопрос/);
  assert.throws(() => validateChecklist(`${questions}\n${row.replace("{color:#0052cc}*ТРЕБУЕТ УТОЧНЕНИЯ*{color}", "OK")}`), /ожидается статус ТРЕБУЕТ УТОЧНЕНИЯ/);
});
