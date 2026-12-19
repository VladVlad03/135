import * as N from "expo-notifications";
import { Platform } from "react-native";
import { Data } from "../types";
import { active, done } from "../engine";
import { days, iso, weekday } from "../dates";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});
export async function permission() {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync("planner", {
      name: "Планирование",
      importance: N.AndroidImportance.DEFAULT,
    });
  return (await N.requestPermissionsAsync()).granted;
}
export async function schedule(d: Data) {
  const p = d.prefs;
  await N.cancelAllScheduledNotificationsAsync();
  if (!p.notify || !d.ready || !(await N.getPermissionsAsync()).granted) return;
  const queue: { date: Date; body: string }[] = [];
  function plan(s: string, time: string, k: number, body: string) {
    if (!p.alerts[k] || p.rest.includes(weekday(s))) return;
    const date = new Date(s + "T" + time + ":00");
    if (+date > Date.now()) queue.push({ date, body });
  }
  for (const s of days(iso(), 35)) {
    plan(s, p.am, 0, "Доброе утро! Какие пять шагов ты сделаешь сегодня?");
    plan(s, p.pm, 1, "Время подвести итоги дня");
    if (weekday(s) === p.week)
      plan(s, p.am, 2, "Новая неделя — новая главная цель");
    if (weekday(s) === (p.week + 6) % 7)
      plan(s, p.pm, 3, "Посмотрим, чего ты достиг за эту неделю?");
  }
  for (const t of d.tasks.filter((t) => active(t) && !done(t))) {
    if (t.reminder) plan(t.day, t.reminder, 4, t.title);
    if (t.deadline)
      plan(t.deadline, t.time || p.am, 5, "Сегодня срок · " + t.title);
    if (t.kind === 2) plan(t.day, p.pm, 6, "Осталось в плане · " + t.title);
  }
  for (const { date, body } of queue
    .sort((a, b) => +a.date - +b.date)
    .slice(0, 60))
    await N.scheduleNotificationAsync({
      content: { title: "135", body },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: "planner",
      },
    });
}
