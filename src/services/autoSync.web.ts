import { create } from "zustand";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { state, usePlan, change, toast } from "../store";
import { read } from "../db";
import { empty } from "../types";
import { equal, extract, clean, Plan, Choice, mergeTasks } from "../taskMerge";
import { validate } from "./backup";
import { rollover } from "../engine";

const settings = "135.sync.connection.v1",
  ownerKey = "135.sync.owner.v1",
  baseline = "135.sync.base.v1";
type Link = { url: string; api: string; owner: string; email: string };
type Status = {
  email: string;
  busy: boolean;
  message: string;
  conflicts: string[];
  connected: boolean;
};
export const useStatus = create<Status>(() => ({
  email: "",
  busy: false,
  message: "",
  conflicts: [],
  connected: false,
}));
const update = useStatus.setState;
let client: SupabaseClient | undefined,
  link: Link | undefined,
  serial = 0;
let debounce: ReturnType<typeof setTimeout>;
let conflictAt: { rev: number; local: Plan } | undefined;
const authKey = (url: string) => "135.auth." + new URL(url).hostname;
function connect(url: string, api: string) {
  if (!/^https:\/\/[a-z0-9]{10,40}\.supabase\.co$/.test(url))
    throw Error("Скопируйте Project URL вида https://…supabase.co");
  if (!/^sb_publishable_[a-zA-Z0-9_-]{10,}$/.test(api))
    throw Error("Нужен публичный ключ sb_publishable_…");
  return createClient(url, api, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: authKey(url),
    },
  });
}
function validated(plan: unknown): Plan {
  if (
    !plan ||
    typeof plan !== "object" ||
    !("tasks" in plan) ||
    !("history" in plan)
  )
    throw Error("Не удалось проверить план. Синхронизация остановлена.");
  return extract(
    validate({ ...empty(), tasks: plan.tasks, history: plan.history }),
  );
}
function ownerId(l: Link) {
  return l.url + "#" + l.owner;
}
export function unlink(reset = false) {
  serial++;
  clearTimeout(debounce);
  const old = client,
    was = link;
  client = undefined;
  link = undefined;
  conflictAt = undefined;
  localStorage.removeItem(settings);
  if (reset) {
    localStorage.removeItem(ownerKey);
    localStorage.removeItem(baseline);
  }
  if (old) {
    void old.auth.stopAutoRefresh();
    void old.auth.signOut({ scope: "local" }).catch(() => {});
  }
  if (was) localStorage.removeItem(authKey(was.url));
  update({
    email: "",
    connected: false,
    busy: false,
    message: "Синхронизация выключена. Местные задачи сохранены.",
    conflicts: [],
  });
}
function fail(err: unknown) {
  const msg = err instanceof Error ? err.message : "Ошибка подключения";
  update({
    message: /fetch|network|load failed|offline/i.test(msg)
      ? "Нет связи. Изменения сохранены здесь. Повторим автоматически."
      : msg,
  });
}
export async function login(
  rawUrl: string,
  key: string,
  email: string,
  password: string,
) {
  if (useStatus.getState().busy || link) return;
  const url = rawUrl.trim().toLowerCase().replace(/\/+$/, ""),
    api = key.trim();
  const token = ++serial;
  update({ busy: true, message: "Входим…" });
  let candidate: SupabaseClient | undefined;
  try {
    if (!email.trim() || !password)
      throw Error("Введите почту и пароль пользователя приложения");
    candidate = connect(url, api);
    const { data, error } = await candidate.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (token !== serial) return;
    if (error || !data.user)
      throw Error(
        error?.status === 429
          ? "Слишком много попыток. Попробуйте позже."
          : "Проверьте адрес проекта, ключ, почту и пароль пользователя Supabase Auth.",
      );
    const next = {
      url,
      api,
      email: data.user.email || email,
      owner: data.user.id,
    };
    const owner = localStorage.getItem(ownerKey);
    if (owner && owner !== ownerId(next))
      throw Error(
        "На устройстве есть план другого аккаунта. Войдите в прежний аккаунт или сделайте копию JSON и очистите локальный профиль.",
      );
    localStorage.setItem(ownerKey, ownerId(next));
    localStorage.setItem(settings, JSON.stringify(next));
    client = candidate;
    link = next;
    update({
      email: next.email,
      connected: true,
      message: "Проверяем задачи…",
    });
  } catch (e) {
    if (token === serial) fail(e);
    if (candidate && !link) {
      void candidate.auth.stopAutoRefresh();
      void candidate.auth.signOut({ scope: "local" }).catch(() => {});
    }
  } finally {
    if (token === serial) update({ busy: false });
  }
  if (link && token === serial) void runSync();
}
function soon(delay = 800) {
  clearTimeout(debounce);
  debounce = setTimeout(() => void runSync(), delay);
}
function verifyError(error: { code?: string; message?: string }) {
  if (error.code === "42501")
    throw Error("Нет доступа. Проверьте пользователя и выполните sync.sql.");
  if (error.code === "PGRST205" || error.code === "42P01")
    throw Error("Таблица не найдена. Запустите sync.sql в SQL Editor.");
  if (error.code === "PGRST301" || error.code === "PGRST303")
    throw Error("Сеанс истёк. Отключите синхронизацию и войдите снова.");
  if (/fetch|network|load failed/i.test(error.message || ""))
    throw Error("Network error");
  throw Error("Ошибка Supabase. Проверьте sync.sql и настройки проекта.");
}
export async function runSync(choice?: Choice) {
  if (
    !client ||
    !link ||
    useStatus.getState().busy ||
    state().fatal ||
    document.hidden
  )
    return;
  const current = link,
    db = client,
    token = serial;
  const valid = () =>
    token === serial &&
    localStorage.getItem(settings) === JSON.stringify(current);
  if (!valid()) return;
  // Keep editor drafts on their original baseline until saved or dismissed.
  if (/\/task\/?$/.test(location.pathname)) return;
  update({ busy: true });
  try {
    const auth = await db.auth.getSession();
    if (!valid()) return;
    if (auth.data.session?.user.id !== current.owner)
      throw Error("Сеанс завершён. Отключите синхронизацию и войдите снова.");
    const prev = localStorage.getItem(baseline);
    const base = prev ? validated(JSON.parse(prev)) : clean;
    const mine = extract(state().data);
    const fresh = () =>
      valid() &&
      localStorage.getItem(baseline) === prev &&
      equal(mine, extract(state().data)) &&
      equal(mine, extract(read())) &&
      !/\/task\/?$/.test(location.pathname);
    const table = () => db.from("planner135_sync");
    const { data: row, error } = await table()
      .select("rev,plan")
      .eq("owner", current.owner)
      .maybeSingle();
    if (error) verifyError(error);
    if (!fresh()) {
      soon();
      return;
    }
    if (!row && prev)
      throw Error(
        "Облачная запись отсутствует. Местный план сохранён. Проверьте проект.",
      );
    const remote = row ? validated(row.plan) : clean,
      rev = row?.rev ?? 0;
    if (choice && (!conflictAt || conflictAt.rev !== rev || !equal(mine, conflictAt.local)))
      choice = undefined;
    const { plan, conflicts, overflow } = mergeTasks(
      base,
      mine,
      remote,
      state().data.prefs.week,
      choice,
    );
    if (conflicts.length && !choice) {
      if (!conflictAt) toast("Две версии задачи. Откройте профиль.");
      conflictAt = { rev, local: mine };
      update({
        conflicts,
        message:
          "Эти задачи менялись на обоих устройствах. Выберите версии для них.",
      });
      return;
    }
    conflictAt = undefined;
    update({ conflicts: [] });
    if (overflow) throw Error(overflow);
    if (!row || !equal(plan, remote)) {
      const result = row
        ? await table()
            .update({ plan, rev: rev + 1 })
            .eq("owner", current.owner)
            .eq("rev", rev)
            .select("rev")
        : await table()
            .insert({ plan, owner: current.owner, rev: 1 })
            .select("rev");
      if (!valid()) return;
      if (
        result.error?.code === "23505" ||
        (!result.error && !result.data?.length)
      ) {
        soon(300);
        return;
      }
      if (result.error) verifyError(result.error);
    }
    if (!fresh()) {
      soon();
      return;
    }
    if (!equal(mine, plan)) {
      const ok = change(
        (d) => {
          d.tasks = plan.tasks;
          d.history = plan.history;
          rollover(d, state().today);
        },
        "",
        false,
      );
      if (!ok) throw Error("Нет места для задач. Сохраните локальную копию.");
    }
    localStorage.setItem(baseline, JSON.stringify(plan));
    update({
      message: "Синхронизировано · " + new Date().toLocaleTimeString("ru-RU"),
      conflicts: [],
    });
  } catch (e) {
    if (token === serial) fail(e);
  } finally {
    if (token === serial) update({ busy: false });
  }
}
export function startSync() {
  if (state().fatal) return () => {};
  try {
    const raw = localStorage.getItem(settings);
    if (raw && !link) {
      const saved: Link = JSON.parse(raw);
      if (localStorage.getItem(ownerKey) !== ownerId(saved))
        throw Error("Подключите прежний аккаунт");
      client = connect(saved.url, saved.api);
      link = saved;
      update({ email: saved.email, connected: true });
    }
  } catch (e) {
    fail(e);
  }
  const wake = () => {
    if (link && !document.hidden) soon(60);
  };
  const tab = (event: StorageEvent) => {
    if (event.key === settings && event.newValue !== JSON.stringify(link)) {
      ++serial;
      link = undefined;
      client = undefined;
      update({
        busy: false,
        connected: false,
        email: "",
        message: "Аккаунт изменился в другой вкладке. Обновите страницу.",
        conflicts: [],
      });
    }
    if (event.key === "planner135" && event.newValue) {
      try {
        const data = validate(JSON.parse(event.newValue));
        usePlan.setState({ data, prev: undefined });
      } catch {}
    }
  };
  const unsubscribe = usePlan.subscribe((s, p) => {
    if (link && s.data !== p.data && !equal(extract(s.data), extract(p.data)))
      soon();
  });
  const timer = setInterval(() => {
    if (link) void runSync();
  }, 15000);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  window.addEventListener("focus", wake);
  window.addEventListener("storage", tab);
  wake();
  return () => {
    unsubscribe();
    clearTimeout(debounce);
    clearInterval(timer);
    window.removeEventListener("storage", tab);
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("focus", wake);
    window.removeEventListener("online", wake);
  };
}
