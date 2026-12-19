import { useState } from "react";
import { router } from "expo-router";
import {
  T,
  H,
  Tap,
  Button,
  Card,
  Fold,
  Hint,
  Field,
  Page,
  useC,
} from "../src/ui";
import { Metric, report } from "../src/Charts";
import { usePlan, useIndex, change, state, toast, set } from "../src/store";
import { Data, empty } from "../src/types";
import { series, span, done, rollover, put, locked } from "../src/engine";
import { Preferences } from "../src/Preferences";
import { CloudPanel, disconnectBeforeReplace } from "../src/CloudPanel";
import { exportFile, importFile } from "../src/services/backup";
import { enabled, sync } from "../src/services/cloud";
export default function Profile() {
  const { data: d, today } = usePlan(),
    i = useIndex(),
    c = useC(),
    [confirm, ask] = useState<Data>(),
    [email, user] = useState(""),
    [password, pass] = useState(""),
    [upload, approve] = useState(false);
  const all = d.tasks.filter((t) => !t.deleted && done(t) && t.day <= today);
  async function run(fn: () => Promise<Data | void>) {
    try {
      const result = await fn();
      if (result) ask(result);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Ошибка операции");
    }
  }
  function apply() {
    if (!confirm) return;
    disconnectBeforeReplace();
    if (
      change(
        (a) => {
          Object.assign(a, confirm);
          rollover(a, today);
        },
        "",
        false,
      )
    ) {
      set({ selected: today, prev: undefined });
      toast("Данные обновлены");
      router.replace("/");
    }
  }
  return (
    <Page title="Профиль">
      <Card>
        <H>{d.prefs.name || "Мой план"}</H>
        <Hint>С вами с {d.created}</Hint>
        <Metric name="Завершено задач" value={all.length} />
        <Metric
          name="Достигнуто целей"
          value={all.filter((t) => !t.kind).length}
        />
        {d.prefs.game && (
          <>
            <Metric
              name="Лучшая серия"
              value={series(i, span(d, today), today).best}
            />
            <H>Достижения</H>
            {Object.entries(d.awards).map(([name, s]) => (
              <T key={name} color={c.bright}>
                ✦ {name} · {s}
              </T>
            ))}
            {!Object.keys(d.awards).length && (
              <Hint>Завершите задачу, чтобы получить «Первый шаг».</Hint>
            )}
          </>
        )}
      </Card>
      <CloudPanel />
      <Preferences />
      <Fold title="История отчётов" initial={false}>
        {[d.daily, d.weekly].map((set, j) => (
          <Card key={j}>
            <H>{j ? "Недели" : "Дни"}</H>
            {Object.keys(set).length ? (
              Object.keys(set)
                .sort()
                .reverse()
                .map((s) => (
                  <Tap key={s} on={() => report(s, !!j)}>
                    <T>
                      {s} ·{" "}
                      {set[s].score == null
                        ? "Нет данных"
                        : Math.round(set[s].score!) + "%"}
                    </T>
                  </Tap>
                ))
            ) : (
              <Hint>Пока нет отчётов</Hint>
            )}
          </Card>
        ))}
      </Fold>
      <Fold title="Удалённые задачи" initial={false}>
        {d.tasks
          .filter((t) => t.deleted)
          .map((t) => (
            <Card key={t.id}>
              <T>
                {t.title} · {t.day}
              </T>
              <Button
                minor
                on={() =>
                  change((a) => {
                    put(a, {
                      ...t,
                      deleted: false,
                      ...(locked(a, t)
                        ? { day: today, id: t.id + "r", repeat: 0, status: 0 }
                        : {}),
                    });
                    if (locked(a, t))
                      a.tasks = a.tasks.filter((x) => x.id !== t.id);
                  }, "Задача восстановлена")
                }
              >
                {locked(d, t) ? "Вернуть на сегодня" : "Восстановить"}
              </Button>
            </Card>
          ))}
        {!d.tasks.some((t) => t.deleted) && <Hint>Здесь пока пусто</Hint>}
      </Fold>
      <H>Данные</H>
      <Button minor on={() => run(() => exportFile(d))}>
        Резервная копия JSON
      </Button>
      <Button minor on={() => run(() => exportFile(d, true))}>
        Экспорт CSV
      </Button>
      <Button minor on={() => run(importFile)}>
        Загрузить копию
      </Button>
      {enabled && (
        <Card>
          <H>Supabase</H>
          <Field
            placeholder="Электронная почта"
            autoCapitalize="none"
            value={email}
            onChangeText={user}
          />
          <Field
            placeholder="Пароль"
            secureTextEntry
            value={password}
            onChangeText={pass}
          />
          <Button minor on={() => run(() => sync(email, password))}>
            Загрузить из облака
          </Button>
          <Button minor on={() => approve(true)}>
            Отправить в облако
          </Button>
          {upload && (
            <>
              <Hint>Заменить облачную копию данными этого телефона?</Hint>
              <Button
                on={() => {
                  approve(false);
                  run(async () => {
                    await sync(email, password, state().data);
                    toast("Копия сохранена");
                  });
                }}
              >
                Заменить
              </Button>
              <Button minor on={() => approve(false)}>
                Отмена
              </Button>
            </>
          )}
        </Card>
      )}
      <Button red on={() => ask(empty())}>
        Удалить локальные данные
      </Button>
      {confirm && (
        <Card>
          <H>
            {confirm.ready
              ? "Заменить локальные данные?"
              : "Удалить всё с устройства?"}
          </H>
          <Hint>
            Текущие записи будут заменены. Отменить это действие нельзя.
          </Hint>
          <Button red on={apply}>
            Подтвердить
          </Button>
          <Button minor on={() => ask(undefined)}>
            Отмена
          </Button>
        </Card>
      )}
    </Page>
  );
}
