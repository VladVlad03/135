import test from "node:test";
import assert from "node:assert/strict";
import { blank, empty, Task } from "../src/types";
import { add, days, period, start } from "../src/dates";
import {
  weighted,
  put,
  daily,
  average,
  series,
  toggle,
  rollover,
  indexData,
  expand,
  achievements,
  stats,
  grade,
} from "../src/engine";
const mon = "2026-12-14";
function task(kind = 2, done = false, day = mon): Task {
  return { ...blank(day, kind), title: "Тест", status: done ? 2 : 0 };
}
test("пустой план не снижает среднее", () => {
  assert.equal(daily([]), null);
  assert.equal(weighted([]), null);
  assert.equal(average([100, null, 0]), 50);
  assert.equal(daily([task(), ...Array(4).fill(task(2, true))]), 80);
});
test("пример 1–3–5 из спецификации", () => {
  const plan = [
    task(0, true),
    task(1, true),
    task(1, true),
    task(1),
    ...Array(28).fill(task(2, true)),
    ...Array(7).fill(task()),
  ];
  assert.equal(weighted(plan), 84);
});
test("вес отсутствующей категории распределяется пропорционально", () => {
  assert.equal(weighted([task(0, true), task(1)]), 4000 / 70);
  assert.equal(weighted([task(2, true)]), 100);
});
test("частичная цель и завершение последнего этапа", () => {
  const d = empty(mon),
    goal = {
      ...task(0),
      subs: [
        { title: "А", done: true },
        { title: "Б", done: false },
      ],
    };
  put(d, goal);
  assert.equal(weighted(d.tasks), 50);
  toggle(d, goal, 1);
  assert.equal(weighted(d.tasks), 100);
  toggle(d, d.tasks[0], 0);
  assert.equal(weighted(d.tasks), 50);
});
test("39 мест на неделю и новая неделя", () => {
  const d = empty(mon);
  put(d, task(0));
  for (let i = 0; i < 3; i++) put(d, task(1));
  for (const day of days(mon, 7))
    for (let i = 0; i < 5; i++) put(d, task(2, false, day));
  assert.equal(d.tasks.length, 39);
  for (const k of [0, 1, 2])
    assert.throws(() => put(d, task(k, false, add(mon, 6))), /Лимит/);
  put(d, task(0, false, add(mon, 7)));
});
test("перенос не улучшает прошлый день, баллы только один раз", () => {
  const d = empty(mon),
    a = put(d, task()),
    b = add(mon, 1);
  put(d, task(2, true));
  rollover(d, b);
  const next = put(d, { ...a, day: b });
  toggle(d, next);
  const idx = indexData(d);
  assert.equal(idx.score(mon), 50);
  assert.equal(idx.score(b), 100);
  assert.equal(stats(d, idx, days(mon, 7), b).finished, 2);
  assert.equal(d.history.filter((h) => h.status === 3).length, 1);
  assert.throws(() => put(d, { ...a, day: add(b, 1) }));
});
test("при переполнении исходная задача остаётся на месте", () => {
  const d = empty(mon),
    a = put(d, task()),
    b = add(mon, 1);
  for (let i = 0; i < 5; i++) put(d, task(2, false, b));
  assert.throws(() => put(d, { ...a, day: b }));
  assert.equal(a.status, 0);
  assert.equal(d.history.length, 6);
});
test("отмена выполнения и восстановление после удаления", () => {
  const d = empty(mon),
    a = put(d, task());
  toggle(d, a);
  toggle(d, d.tasks[0]);
  assert.equal(daily(d.tasks), 0);
  put(d, { ...a, deleted: true });
  assert.equal(indexData(d).score(mon), null);
  put(d, a);
  assert.equal(indexData(d).score(mon), 0);
});
test("выходные нейтральны, пропуск буднего дня обрывает серию", () => {
  const d = empty(mon);
  for (const j of [3, 4, 5, 7]) put(d, task(2, true, add(mon, j)));
  const idx = indexData(d);
  assert.deepEqual(series(idx, days(mon, 8), add(mon, 7)), {
    run: 3,
    best: 3,
    total: 3,
  });
  assert.equal(series(idx, days(mon, 10), add(mon, 9)).run, 0);
});
test("ровно 75% засчитываются и 7 дней дают достижение", () => {
  const d = empty(mon);
  d.prefs.rest = [];
  for (const s of days(mon, 7))
    for (let j = 0; j < 4; j++) put(d, task(2, !!j, s));
  assert.ok(achievements(d, add(mon, 6)).includes("В ритме"));
  assert.equal(grade(75)[0], "Продуктивно");
});
test("високосный год и границы года, недели и месяца", () => {
  assert.equal(period("2024-02-20", 2, 1).length, 29);
  assert.equal(period("2024-01-01", 3, 1).length, 366);
  assert.equal(add("2026-12-31", 1), "2027-01-01");
  assert.equal(start("2027-01-01", 0), "2026-12-27");
  assert.equal(period("2026-12-31", 2, 1, 1)[0], "2027-01-01");
});
test("повторения не дублируются и не нарушают лимит", () => {
  const d = empty(mon);
  for (let j = 0; j < 5; j++) put(d, task(2, false, add(mon, 1)));
  put(d, { ...task(2, true), repeat: 1 });
  expand(d, add(mon, 3));
  expand(d, add(mon, 3));
  assert.equal(d.tasks.length, 8);
  assert.equal(indexData(d).score(add(mon, 2)), 0);
});
test("закрытие недели не переписывает результат повторно", () => {
  const d = empty(mon),
    goal = put(d, task(0, true));
  rollover(d, add(mon, 7));
  rollover(d, add(mon, 8));
  assert.equal(d.weekly[mon].score, 100);
  assert.throws(() => toggle(d, goal));
  assert.equal(Object.keys(d.weekly).length, 1);
});
