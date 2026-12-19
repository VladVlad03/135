import { create } from "zustand";
import { useMemo } from "react";
import { Data, empty } from "./types";
import { iso, add, start } from "./dates";
import {
  achievements,
  weighted,
  expand,
  indexData,
  rollover,
  structured,
} from "./engine";
import { read, save } from "./db";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
type State = {
  data: Data;
  today: string;
  selected: string;
  toast: string;
  prev?: Data;
  fatal?: string;
  adding: boolean;
};
const today = iso();
export const usePlan = create<State>(() => ({
  data: empty(),
  today,
  selected: today,
  toast: "",
  adding: false,
}));
export const state = usePlan.getState,
  set = usePlan.setState;
export const useIndex = () => {
  const d = usePlan((s) => s.data);
  return useMemo(() => indexData(d), [d]);
};
let timer: ReturnType<typeof setTimeout>;
export function toast(message: string, prev?: Data) {
  clearTimeout(timer);
  set({ toast: message, prev });
  timer = setTimeout(() => set({ toast: "", prev: undefined }), 4500);
}
export function buzz() {
  if (state().data.prefs.haptic && Platform.OS !== "web")
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
export function change(fn: (d: Data) => void, message = "", refresh = true) {
  const before = state().data,
    d = structured(before);
  try {
    fn(d);
    if (refresh && d.prefs.game) {
      if (
        indexData(before).score(state().today) !== 100 &&
        indexData(d).score(state().today) === 100
      )
        message = "✦  План на день выполнен!";
      const earned = achievements(d, state().today).filter((k) => !d.awards[k]);
      if (earned.length) {
        earned.forEach((k) => (d.awards[k] = state().today));
        message = "✦  " + earned.join(" · ");
        buzz();
      }
    }
    d.updated = Date.now();
    save(d);
    set({ data: d });
    if (message) toast(message, before);
    else if (state().prev) toast("");
    return true;
  } catch (e) {
    toast(e instanceof Error ? e.message : "Не удалось сохранить данные");
    return false;
  }
}
export function undo() {
  const p = state().prev;
  if (p && change((d) => Object.assign(d, p), "", false))
    toast("Действие отменено");
}
export function selectDay(s: string) {
  if (s > add(state().today, 35) && state().data.tasks.some((t) => t.repeat))
    change((d) => expand(d, s), "", false);
  set({ selected: s });
}
export function evening() {
  const { today, data: d } = state(),
    w = start(today, d.prefs.week),
    last = add(w, 6) === today;
  if (
    !d.ready ||
    new Date().toTimeString().slice(0, 5) < d.prefs.pm ||
    (d.daily[today] && (!last || d.weekly[w]))
  )
    return;
  change(
    (a) => {
      const idx = indexData(a);
      if (!a.daily[today])
        a.daily[today] = { texts: [], mood: 0, score: idx.score(today) };
      if (last && !a.weekly[w])
        a.weekly[w] = { texts: [], mood: 0, score: weighted(idx.week(w)) };
    },
    "",
    false,
  );
}
export function boot(first = false) {
  try {
    const now = iso(),
      old = state(),
      d = first ? read() : structured(old.data);
    rollover(d, now);
    save(d);
    set({
      data: d,
      today: now,
      selected: first || old.selected === old.today ? now : old.selected,
      fatal: undefined,
      prev: undefined,
    });
  } catch (e) {
    set({ fatal: "Не удалось открыть хранилище. " + String(e) });
  }
}
