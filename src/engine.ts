import { add, days, iso, start, weekday, date } from "./dates";
import { Data, Task, limits, uid } from "./types";
export const done = (t: Task) => t.status === 2;
export const active = (t: Task) => !t.deleted && t.status < 3;
export const fraction = (t: Task) =>
  done(t)
    ? 1
    : t.status >= 3 || !t.subs.length
      ? 0
      : t.subs.filter((x) => x.done).length / t.subs.length;
export function average(ns: (number | null | undefined)[]) {
  const vals = ns.filter((v): v is number => typeof v === "number");
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}
export const pct = (n: number | null | undefined) =>
  n == null ? "Нет данных" : Math.round(n) + "%";
export function grade(p: number | null) {
  return p === null
    ? (["План открыт", "Начните с одного шага", "muted"] as const)
    : p >= 90
      ? ([
          "Отличный результат",
          "Есть повод собой гордиться",
          "bright",
        ] as const)
      : p >= 75
        ? (["Продуктивно", "Вы держите хороший темп", "green"] as const)
        : p >= 50
          ? (["Хороший прогресс", "Вы уже на полпути", "sky"] as const)
          : p >= 25
            ? ([
                "Есть куда расти",
                "Каждый шаг имеет значение",
                "warn",
              ] as const)
            : ([
                "Время перезагрузиться",
                "Двигайтесь в своём темпе",
                "muted",
              ] as const);
}
export const group = (d: Data, s: string, k: number) =>
  d.tasks
    .filter(
      (t) =>
        !t.deleted &&
        t.kind === k &&
        (k === 2
          ? t.day === s
          : start(t.day, d.prefs.week) === start(s, d.prefs.week)),
    )
    .sort((a, b) => Number(done(a)) - Number(done(b)) || a.order - b.order);
export const count = (arr: Task[]) => arr.filter(done).length;
export const daily = (arr: Task[]) =>
  arr.length ? (100 * count(arr)) / arr.length : null;
export function weighted(arr: Task[]) {
  let sum = 0,
    weights = 0;
  [40, 30, 30].forEach((w, k) => {
    let part = average(
      arr.filter((t) => t.kind === k && !t.deleted).map(fraction),
    );
    if (part != null) {
      sum += w * part;
      weights += w;
    }
  });
  return weights ? (sum * 100) / weights : null;
}
export function indexData(d: Data) {
  const byDay = new Map<string, Task[]>(),
    byWeek = new Map<string, Task[]>();
  for (const t of d.tasks)
    if (!t.deleted) {
      let w = start(t.day, d.prefs.week);
      if (!byWeek.has(w)) byWeek.set(w, []);
      byWeek.get(w)!.push(t);
      if (t.kind === 2) {
        if (!byDay.has(t.day)) byDay.set(t.day, []);
        byDay.get(t.day)!.push(t);
      }
    }
  const day = (s: string) => d.daily[s]?.plan ?? byDay.get(s) ?? [];
  const week = (s: string) => {
    const a = start(s, d.prefs.week);
    return d.weekly[a]?.plan ?? byWeek.get(a) ?? [];
  };
  const score = (s: string) => daily(day(s));
  const rest = (s: string) =>
    d.daily[s]?.rest ?? d.prefs.rest.includes(weekday(s));
  return { day, week, score, rest };
}
export type Index = ReturnType<typeof indexData>;
export function series(idx: Index, ds: string[], today = iso()) {
  let run = 0,
    best = 0,
    total = 0;
  for (const s of ds) {
    if (s > today || idx.rest(s)) continue;
    if ((idx.score(s) ?? 0) >= 75) {
      run++;
      total++;
      best = Math.max(run, best);
    } else if (s < today) run = 0;
  }
  return { run, best, total };
}
export function span(d: Data, today: string) {
  const first = d.tasks.reduce((s, t) => (t.day < s ? t.day : s), d.created);
  return days(
    first,
    Math.max(1, 1 + Math.round((+date(today) - +date(first)) / 86400000)),
  );
}
export function stats(d: Data, i: Index, ds: string[], today = iso()) {
  const until = ds.filter((s) => s <= today),
    weeks = ds.filter((s) => weekday(s) === d.prefs.week && s <= today);
  const all =
    ds.length === 7
      ? i.week(ds[0])
      : ds.length === 1
        ? i.day(ds[0])
        : d.tasks.filter(
            (t) => !t.deleted && t.day >= ds[0] && t.day <= ds[ds.length - 1],
          );
  const goals = all.filter((t) => !t.kind);
  const mean = average(until.map(i.score)),
    wm = average(weeks.map((s) => weighted(i.week(s))));
  const score =
    ds.length === 7 ? weighted(all) : ds.length === 1 ? daily(all) : mean;
  const perfect = until.filter((s) => i.score(s) === 100).length;
  const buckets = days(start(ds[0], d.prefs.week), 7).map((a) => {
    let set = until.filter(
      (s) => weekday(s) === weekday(a) && i.score(s) != null,
    );
    return { a, n: set.length, value: average(set.map(i.score)) };
  });
  const top = buckets
    .slice()
    .filter((b) => b.n)
    .sort((a, b) => b.value! - a.value!)[0];
  return {
    all,
    mean,
    wm,
    score,
    perfect,
    goals: daily(goals),
    finished: count(all),
    moved: all.filter((t) => t.status === 3).length,
    buckets,
    top,
    ...series(i, until, today),
  };
}
export function locked(d: Data, t: Task) {
  return !!(t.kind === 2
    ? d.daily[t.day]?.plan
    : d.weekly[start(t.day, d.prefs.week)]?.plan);
}
export function log(d: Data, t: Task) {
  d.history.push({
    at: new Date().toISOString(),
    id: t.id,
    status: t.deleted ? -1 : t.status,
    day: t.day,
  });
}
export function put(d: Data, input: Task) {
  let t = { ...input, title: input.title.trim() };
  if (!t.title) throw Error("Введите название");
  const old = d.tasks.find((x) => x.id === t.id);
  const moving = old && old.day !== t.day;
  if (old && locked(d, old) && !moving) throw Error("Итог уже зафиксирован");
  if (locked(d, t)) throw Error("Выберите открытый день");
  if (
    !t.deleted &&
    group(d, t.day, t.kind).filter((x) => active(x) && x.id !== t.id).length >=
      limits[t.kind] &&
    active(t)
  )
    throw Error("Лимит задач");
  if (moving && old) {
    if (
      !active(old) ||
      done(old) ||
      d.tasks.some((x) => x.source === old.id && !x.deleted)
    )
      throw Error("Нельзя перенести эту задачу повторно");
    if (
      t.kind === 2 ||
      start(old.day, d.prefs.week) !== start(t.day, d.prefs.week)
    ) {
      old.status = 3;
      old.repeat = 0;
      log(d, old);
      t = {
        ...t,
        id: uid(),
        source: old.id,
        status: 0,
        repeat: 0,
        order: Date.now(),
      };
    }
  }
  if (t.status === 2) t.subs = t.subs.map((s) => ({ ...s, done: true }));
  const at = d.tasks.findIndex((x) => x.id === t.id);
  if (
    at < 0 ||
    d.tasks[at].status !== t.status ||
    d.tasks[at].deleted !== t.deleted ||
    moving
  )
    log(d, t);
  if (at < 0) d.tasks.push(t);
  else d.tasks[at] = t;
  if (
    !t.parent &&
    (t.deleted || t.status === 4 || old?.repeat !== t.repeat || moving)
  )
    d.tasks = d.tasks.filter(
      (x) => x.parent !== input.id || x.day <= iso() || x.status !== 0,
    );
  return t;
}
export function toggle(d: Data, t: Task, sub = -1) {
  if (!active(t)) return;
  const subs = t.subs.map((s, j) => ({
    ...s,
    done: sub === -1 ? !done(t) : sub === j ? !s.done : s.done,
  }));
  put(d, {
    ...t,
    subs,
    status:
      sub === -1
        ? done(t)
          ? 0
          : 2
        : subs.every((s) => s.done)
          ? 2
          : subs.some((s) => s.done)
            ? 1
            : 0,
  });
}
export function stopRepeat(d: Data, id: string, today = iso()) {
  const parent = d.tasks.find((v) => v.id === id);
  if (!parent) return;
  parent.repeat = 0;
  d.tasks = d.tasks.filter(
    (t) => t.parent !== id || t.day <= today || t.status !== 0,
  );
}
export function expand(d: Data, through: string) {
  const seen = new Set(d.tasks.map((t) => t.parent + ":" + t.day));
  for (const t of d.tasks.slice())
    if (
      (t.repeat === 1 || t.repeat === 7) &&
      !t.deleted &&
      !t.parent &&
      t.status < 3
    ) {
      for (
        let day = add(t.day, t.repeat);
        day <= through;
        day = add(day, t.repeat)
      ) {
        if (
          seen.has(t.id + ":" + day) ||
          locked(d, { ...t, day }) ||
          group(d, day, t.kind).filter(active).length >= limits[t.kind]
        )
          continue;
        const offset = (v: string) =>
          v ? add(day, Math.round((+date(v) - +date(t.day)) / 86400000)) : "";
        put(d, {
          ...t,
          id: t.id + "_repeat_" + day,
          parent: t.id,
          day,
          deadline: offset(t.deadline),
          repeat: 0,
          status: 0,
          subs: t.subs.map((x) => ({ ...x, done: false })),
        });
      }
    }
}
export function rollover(d: Data, today = iso(), through = add(today, 35)) {
  expand(d, through);
  const i = indexData(d);
  for (const s of span(d, today)) {
    if (s >= today) break;
    if (!d.daily[s]?.plan) {
      const plan = i.day(s);
      d.daily[s] = {
        ...(d.daily[s] ?? { texts: [], mood: 0 }),
        rest: i.rest(s),
        plan: structured(plan),
        score: daily(plan),
      };
    }
    const w = start(s, d.prefs.week);
    if (add(w, 7) <= today && !d.weekly[w]?.plan) {
      const plan = i.week(w);
      d.weekly[w] = {
        ...(d.weekly[w] ?? { texts: [], mood: 0 }),
        plan: structured(plan),
        score: weighted(plan),
      };
    }
  }
}
export const structured = <T>(v: T): T => JSON.parse(JSON.stringify(v));
export function achievements(d: Data, today: string) {
  const i = indexData(d),
    ds = span(d, today),
    s = series(i, ds, today),
    all = d.tasks.filter((t) => t.day <= today && !t.deleted && done(t)),
    goals = new Set(
      all.filter((t) => !t.kind).map((t) => start(t.day, d.prefs.week)),
    );
  const wins = [...goals].some((w) =>
    [7, 14, 21].every((n) => goals.has(add(w, -n))),
  );
  const conditions: Record<string, boolean> = {
    "Первый шаг": !!all.length,
    "Идеальный день": ds.some((a) => i.score(a) === 100),
    "В ритме": s.best >= 7,
    Дисциплина: s.best >= 30,
    "Сила привычки": s.total >= 100,
    "Большая победа": !!goals.size,
    Стабильность: wins,
    Сотня: all.length >= 100,
    Тысяча: all.length >= 1000,
  };
  return Object.keys(conditions).filter((k) => conditions[k]);
}
