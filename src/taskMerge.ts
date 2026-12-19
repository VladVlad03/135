import { Data, Task, limits } from "./types";
import { start } from "./dates";

export type Plan = Pick<Data, "tasks" | "history">;
export type Choice = "local" | "remote";
export const extract = (d: Data): Plan => ({
  tasks: d.tasks,
  history: d.history,
});
export const clean: Plan = { tasks: [], history: [] };
// PostgreSQL jsonb can return keys in a different order than the browser.
export const key = (value: unknown) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
export const equal = (a: unknown, b: unknown) => a === b || key(a) === key(b);
export function mergeTasks(
  base: Plan,
  local: Plan,
  remote: Plan,
  week: number,
  choice?: Choice,
) {
  const [a, b, c] = [base, local, remote].map(
    (p) => new Map(p.tasks.map((t) => [t.id, t])),
  );
  const tasks: Task[] = [],
    conflicts: string[] = [];
  const slots = new Map<string, number>(),
    copies = new Set<string>();
  let overflow = "";
  for (const id of new Set([...b.keys(), ...c.keys(), ...a.keys()])) {
    const prev = a.get(id),
      mine = b.get(id),
      theirs = c.get(id);
    let pick = mine;
    if (equal(mine, prev)) pick = theirs;
    else if (!equal(theirs, prev) && !equal(mine, theirs)) {
      conflicts.push(mine?.title || theirs?.title || id);
      if (choice === "remote") pick = theirs;
    }
    if (!pick) continue;
    tasks.push(pick);
    if (pick.deleted || pick.status >= 3) continue;
    const date = pick.kind === 2 ? pick.day : start(pick.day, week);
    const slot = pick.kind + "-" + date;
    slots.set(slot, (slots.get(slot) || 0) + 1);
    if (slots.get(slot)! > limits[pick.kind])
      overflow =
        "План переполнен · " +
        date +
        ". Перенесите лишние задачи на одном из устройств.";
    if (pick.source || pick.parent) {
      const ref = pick.source
        ? "move:" + pick.source
        : "repeat:" + pick.parent + ":" + pick.day;
      if (copies.has(ref))
        overflow =
          "Два переноса или повтора · " +
          pick.title +
          ". Оставьте один вариант.";
      copies.add(ref);
    }
  }
  const unique = new Map(
    [...local.history, ...remote.history].map((h) => [key(h), h]),
  );
  const history = [...unique.values()].sort((x, y) =>
    x.at < y.at ? -1 : x.at > y.at ? 1 : key(x) < key(y) ? -1 : 1,
  );
  tasks.sort((x, y) => x.order - y.order || (x.id < y.id ? -1 : 1));
  return { plan: { tasks, history }, conflicts, overflow };
}
