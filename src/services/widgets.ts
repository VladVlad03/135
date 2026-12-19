import { NativeModules, Platform } from "react-native";
import { ExtensionStorage } from "@bacons/apple-targets";
import { Data } from "../types";
import { active, done, indexData, weighted } from "../engine";
import { days, add, start, iso } from "../dates";
export function widgets(d: Data) {
  const i = indexData(d),
    s = iso(),
    arr = i
      .day(s)
      .filter(active)
      .sort((a, b) => a.order - b.order)
      .map((t) => ({ id: t.id, title: t.title, done: done(t) }));
  const snapshot = JSON.stringify({
    date: s,
    tasks: arr,
    progress: Math.round(i.score(s) ?? 0),
    week: Math.round(weighted(i.week(s)) ?? 0),
    goal: i.week(s).find((t) => !t.kind && active(t))?.title || "Цель недели",
    heat: days(add(start(s, d.prefs.week), -77), 84).map((s) =>
      Math.round(i.score(s) ?? -1),
    ),
  });
  if (Platform.OS === "ios") {
    new ExtensionStorage("group.app.planner135.mobile").set("plan", snapshot);
    ExtensionStorage.reloadWidget();
  }
  if (Platform.OS === "android") NativeModules.PlannerWidgets?.update(snapshot);
}
