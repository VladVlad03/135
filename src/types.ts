import { iso } from "./dates";
export const kinds = ["Главная цель", "Важная задача", "Ежедневная задача"];
export const statuses = [
  "Запланировано",
  "В процессе",
  "Выполнено",
  "Перенесено",
  "Отменено",
];
export const limits = [1, 3, 5];
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
export const blank = (day: string, kind = 2) => ({
  id: uid(),
  kind,
  day,
  title: "",
  body: "",
  time: "",
  deadline: "",
  reminder: "",
  category: "",
  tags: "",
  note: "",
  subs: [] as { title: string; done: boolean }[],
  repeat: 0,
  status: 0,
  deleted: false,
  parent: "",
  source: "",
  order: Date.now(),
});
export type Task = ReturnType<typeof blank>;
export const newNote = (day: string) => ({
  id: uid(),
  day,
  title: "",
  body: "",
  category: "Входящие",
  tags: "",
  pin: false,
  folder: 0,
  changed: Date.now(),
  checks: [] as Task["subs"],
});
export type Note = ReturnType<typeof newNote>;
export const settings = () => ({
  name: "",
  theme: 0,
  week: 1,
  rest: [6, 0],
  am: "08:00",
  pm: "21:00",
  motion: true,
  haptic: true,
  game: true,
  notify: false,
  alerts: [true, true, true, true, true, true, true],
});
export type Settings = ReturnType<typeof settings>;
export type Report = {
  texts: string[];
  mood: number;
  score?: number | null;
  plan?: Task[];
  rest?: boolean;
  saved?: boolean;
};
export const empty = (today = iso()) => ({
  version: 1,
  created: today,
  ready: false,
  prefs: settings(),
  tasks: [] as Task[],
  notes: [] as Note[],
  daily: {} as Record<string, Report>,
  weekly: {} as Record<string, Report>,
  history: [] as { at: string; id: string; status: number; day: string }[],
  awards: {} as Record<string, string>,
  updated: 0,
});
export type Data = ReturnType<typeof empty>;
