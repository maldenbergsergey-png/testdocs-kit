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

test("numbered actions must be consecutive and occupy separate Jira lines", () => {
  const row = steps => `|1.|Сохранение|${steps}|Профиль обновлён| | | |`;
  check(row(String.raw`1. Открыть профиль \\ 2. Нажать "Сохранить"`));
  for (const steps of [
    "1. Открыть профиль 2. нажать кнопку",
    "Открыть профиль 2. Нажать кнопку",
    String.raw`1. Открыть профиль\n2. Нажать кнопку`,
    "1. Открыть профиль<br>2. Нажать кнопку",
    String.raw`1. Открыть профиль \\ 3. Нажать кнопку`,
    String.raw`1. Открыть профиль \\ Нажать кнопку`
  ]) {
    assert.throws(() => check(row(steps)), /отдельной отображаемой строке/, steps);
  }
  check(row(String.raw`1. Открыть «2. Проверка» \\ 2. Ввести 2.5`));
  const curl = "{code}curl 'https://test.invalid/'{code}";
  assert.throws(() => check(row("1. Открыть профиль \\\\ Получить токен \\\\ " + curl)), /отдельной отображаемой строке/);
  assert.throws(() => check(row("Запрос \\\\ " + curl)), /отдельной отображаемой строке/);
});

test("filled reports keep request captions, multiline code, raw response and step positions", () => {
  const text = String.raw`1. Открыть профиль \\ 2. Обновить профиль \\ Запрос \\ {code:bash}curl 'https://test.invalid/?view=2.0' \
  --data-raw '{"sample":"1. first 2. second","value":"A||B"}'{code}`;
  const body = '{ "code":"B",  "amount":1.00,\n "message":"2. text|data" }';
  const row = `|1.|Обновление|${text}|HTTP 200|HTTP 400 {code:json}${body}{code}|BE (backend)|{color:#d04437}*НЕ OK*{color}|`;
  const report = header + "\n" + row;
  validateChecklist(report, "report.txt", { stepsOnly: true });
  assert.throws(() => validateChecklist(report), /Фактический результат/);
  assert.throws(() => validateChecklist(report.replace(String.raw` \\ 2. Обновить`, " 2. Обновить"),
    "report.txt", { stepsOnly: true }), /отдельной отображаемой строке/);
});
