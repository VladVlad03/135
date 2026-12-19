import { z } from "zod";
import { Data, statuses, kinds } from "../types";
import { date, iso } from "../dates";
import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Picker from "expo-document-picker";
const str = z.string(),
  bool = z.boolean(),
  num = z.number().finite(),
  day = str.refine((s) => /^20\d\d-\d\d-\d\d$/.test(s) && iso(date(s)) === s),
  kind = num.int().min(0).max(2),
  wd = num.int().min(0).max(6);
const check = z.array(z.object({ title: str, done: bool }));
const common = {
  id: str.regex(/^[a-zA-Z0-9_-]+$/),
  title: str,
  body: str,
  category: str,
  tags: str,
};
const task = z.object({
  ...common,
  day,
  kind,
  time: str,
  deadline: day.or(z.literal("")),
  reminder: str,
  note: str,
  subs: check,
  repeat: z.union([z.literal(0), z.literal(1), z.literal(7)]),
  status: num.int().min(0).max(4),
  deleted: bool,
  source: str,
  parent: str,
  order: num,
});
const reports = z.record(
  day,
  z.object({
    mood: num,
    texts: z.array(str.nullable().transform((x) => x || "")),
    plan: z.array(task).optional(),
    score: num.nullable().optional(),
    saved: bool.optional(),
    rest: bool.optional(),
  }),
);
const schema = z.object({
  version: z.literal(1),
  created: day,
  ready: bool,
  prefs: z.object({
    name: str,
    theme: kind,
    week: wd,
    rest: z.array(wd),
    am: str,
    pm: str,
    motion: bool,
    haptic: bool,
    game: bool,
    notify: bool,
    alerts: z.array(bool).length(7),
  }),
  tasks: z.array(task),
  notes: z.array(
    z.object({
      ...common,
      day: day.or(z.literal("")),
      pin: bool,
      folder: kind,
      changed: num,
      checks: check,
    }),
  ),
  daily: reports,
  weekly: reports,
  history: z.array(z.object({ at: str, id: str, status: num, day })),
  awards: z.record(day),
  updated: num,
});
export function validate(data: unknown): Data {
  const r = schema.safeParse(data);
  if (
    !r.success ||
    new Set(r.data.tasks.map((t) => t.id)).size !== r.data.tasks.length
  )
    throw Error("Повреждён или несовместим файл 135");
  return r.data;
}
export function csv(d: Data) {
  const rows = [
    [
      "Дата",
      "Тип",
      "Название",
      "Статус",
      "Описание",
      "Категория",
      "Теги",
      "Срок",
      "Время",
      "Пункты",
    ],
    ...d.tasks
      .filter((t) => !t.deleted)
      .map((t) => [
        t.day,
        kinds[t.kind],
        t.title,
        statuses[t.status],
        t.body,
        t.category,
        t.tags,
        t.deadline,
        t.time,
        JSON.stringify(t.subs),
      ]),
    ...d.notes.map((n) => [
      n.day,
      "Заметка",
      n.title,
      ["Активна", "Архив", "Корзина"][n.folder],
      n.body,
      n.category,
      n.tags,
      "",
      "",
      JSON.stringify(n.checks),
    ]),
    ...[d.daily, d.weekly].flatMap((set, j) =>
      Object.entries(set).map(([s, r]) => [
        s,
        j ? "Итоги недели" : "Итоги дня",
        "",
        String(r.score ?? ""),
        r.texts.join("\n"),
      ]),
    ),
  ];
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              (/^[=+@\-\t\r]/.test(x) ? "'" : "") +
              x.replace(/"/g, '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n")
  );
}
export async function exportFile(data: Data, table = false) {
  const name = "135-" + iso() + (table ? ".csv" : ".json"),
    body = table ? csv(data) : JSON.stringify(data),
    mime = table ? "text/csv" : "application/json";
  if (Platform.OS === "web") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([body], { type: mime }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    return;
  }
  const path = FileSystem.cacheDirectory + name;
  await FileSystem.writeAsStringAsync(path, body);
  await Sharing.shareAsync(path, { mimeType: mime });
}
export async function importFile() {
  const doc = await Picker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });
  if (doc.canceled) return;
  const f = doc.assets[0];
  return validate(
    JSON.parse(
      f.file ? await f.file.text() : await FileSystem.readAsStringAsync(f.uri),
    ),
  );
}
