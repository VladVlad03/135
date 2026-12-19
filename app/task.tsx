import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Page,
  Field,
  Tap,
  T,
  Hint,
  Row,
  Card,
  Button,
  Fold,
  Tick,
  Seg,
  DateField,
  useC,
  back,
} from "../src/ui";
import { usePlan, change, selectDay, toast } from "../src/store";
import {
  active,
  done,
  group,
  put,
  locked,
  expand,
  stopRepeat,
} from "../src/engine";
import { blank, newNote, kinds, statuses, limits, Task } from "../src/types";
import { add, label } from "../src/dates";
import { Checks } from "../src/Checks";
const validTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export default function Editor() {
  const { id, kind, day, note } = useLocalSearchParams<{
      id: string;
      kind: string;
      day: string;
      note: string;
    }>(),
    { data: d, today } = usePlan(),
    c = useC();
  const old = d.tasks.find((x) => x.id === id),
    n = d.notes.find((x) => x.id === note);
  const [t, set] = useState<Task>(
    () =>
      old || {
        ...blank(day || today, Number(kind || 2)),
        ...(n
          ? {
              title: n.title || n.body.slice(0, 70),
              body: n.body,
              note: n.id,
              subs: n.checks,
              category: n.category,
              tags: n.tags,
            }
          : {}),
      },
  );
  const patch = (a: Partial<Task>) => set({ ...t, ...a });
  const full =
    group(d, t.day, t.kind).filter((a) => active(a) && a.id !== t.id).length >=
    limits[t.kind];
  const fixed = !!old && (locked(d, old) || old.status === 3);
  function save() {
    if (t.status === 2 && t.day > today)
      return toast("Выберите текущую дату для выполнения");
    if (t.day < today && (!old || t.day !== old.day))
      return toast("Выберите сегодня или будущий день");
    if ([t.time, t.reminder].some((v) => v && !validTime(v)))
      return toast("Укажите время в формате 09:30");
    if (t.deadline && t.deadline < t.day)
      return toast("Дедлайн раньше даты задачи");
    const subs = t.subs.filter((a) => a.title.trim());
    if (
      change(
        (a) => {
          put(a, { ...t, subs });
          expand(a, add(today, 35));
        },
        old ? "Задача обновлена" : "Добавлено в план",
      )
    ) {
      selectDay(t.day);
      back();
    }
  }
  function toNote() {
    if (
      change(
        (a) =>
          a.notes.unshift({
            ...newNote(t.day),
            title: t.title,
            body: t.body,
            checks: t.subs,
            category: t.category || "Входящие",
            tags: t.tags,
          }),
        "Сохранено в заметках",
      )
    )
      back();
  }
  if (fixed && old && t.day === old.day)
    return (
      <Page title={kinds[t.kind]}>
        <Card>
          <T size={22} b={2}>
            {t.title}
          </T>
          <Hint>
            {statuses[t.status]} · {label(t.day)}
          </Hint>
          <T>{t.body}</T>
          {t.subs.map((a, j) => (
            <T key={j}>
              {a.done ? "✓" : "○"} {a.title}
            </T>
          ))}
        </Card>
        {active(t) && !done(t) && (
          <Button on={() => patch({ day: today, deadline: "" })}>
            Перенести на сегодня
          </Button>
        )}
        <Button minor on={toNote}>
          В заметки
        </Button>
      </Page>
    );
  return (
    <Page
      title={kinds[t.kind]}
      action={
        <Tap on={save}>
          <T b={2} color={c.bright}>
            Готово
          </T>
        </Tap>
      }
    >
      <Field
        autoFocus={!old}
        placeholder="Название задачи"
        value={t.title}
        onChangeText={(title) => patch({ title })}
      />
      <Field
        placeholder="Описание"
        multiline
        value={t.body}
        onChangeText={(body) => patch({ body })}
      />
      {full && (
        <Card>
          <HLimit />
          <Button minor on={toNote}>
            Сохранить в заметки
          </Button>
          <Button on={() => patch({ day: add(t.day, t.kind === 2 ? 1 : 7) })}>
            {t.kind === 2 ? "На следующий день" : "На следующую неделю"}
          </Button>
        </Card>
      )}
      <Card>
        <DateField
          title={old ? "Дата / перенос" : "Дата"}
          v={t.day}
          on={(day) => patch({ day })}
        />
        <DateField
          title="Дедлайн"
          v={t.deadline}
          optional
          on={(deadline) => patch({ deadline })}
        />
        <Row>
          {(["time", "reminder"] as const).map((key, j) => (
            <View style={{ flex: 1 }} key={key}>
              <Field
                title={j ? "Напоминание" : "Время"}
                placeholder="ЧЧ:ММ"
                maxLength={5}
                value={t[key]}
                onChangeText={(v) => patch({ [key]: v })}
              />
            </View>
          ))}
        </Row>
        {!!t.reminder && !d.prefs.notify && (
          <Hint>Уведомления отключены в профиле</Hint>
        )}
        {!t.parent && (
          <>
            <Hint>Повторение</Hint>
            <Seg
              list={
                t.kind === 2
                  ? ["Нет", "Каждый день", "Раз в неделю"]
                  : ["Нет", "Раз в неделю"]
              }
              v={(t.kind === 2 ? [0, 1, 7] : [0, 7]).indexOf(t.repeat)}
              on={(j) =>
                patch({ repeat: (t.kind === 2 ? [0, 1, 7] : [0, 7])[j] })
              }
            />
          </>
        )}
      </Card>
      {t.parent && d.tasks.some((x) => x.id === t.parent && !!x.repeat) && (
        <Button
          minor
          on={() => {
            if (
              change(
                (a) => stopRepeat(a, t.parent),
                "Будущие повторы отключены",
              )
            )
              back();
          }}
        >
          Отключить следующие повторы
        </Button>
      )}
      <Card>
        <Hint>Статус</Hint>
        <Seg
          list={["В плане", "Делаю", "Готово", "Отмена"]}
          v={[0, 1, 2, 4].indexOf(t.status)}
          on={(j) =>
            patch({
              status: [0, 1, 2, 4][j],
              subs: t.subs.map((x) => ({ ...x, done: j === 2 })),
            })
          }
        />
      </Card>
      <Fold title="Подзадачи">
        <Checks
          items={t.subs}
          on={(subs) =>
            patch({
              subs,
              status:
                subs.length && subs.every((a) => a.done)
                  ? 2
                  : subs.some((a) => a.done)
                    ? 1
                    : 0,
            })
          }
        />
      </Fold>
      <Field
        title="Категория"
        placeholder="Например, работа"
        value={t.category}
        onChangeText={(category) => patch({ category })}
      />
      <Field
        title="Теги"
        placeholder="Через запятую"
        value={t.tags}
        onChangeText={(tags) => patch({ tags })}
      />
      <Fold
        title="Связанная заметка"
        initial={!!t.note}
        meta={t.note ? "1" : ""}
      >
        {d.notes
          .filter((a) => a.folder !== 2)
          .map((a) => (
            <Row key={a.id}>
              <Tick
                title={a.title}
                value={t.note === a.id}
                on={() => patch({ note: t.note === a.id ? "" : a.id })}
              />
              <Tap
                style={{ flex: 1 }}
                on={() =>
                  router.push({ pathname: "/note", params: { id: a.id } })
                }
              >
                <T lines={2}>{a.title || a.body}</T>
              </Tap>
            </Row>
          ))}
        {!d.notes.length && <Hint>Создайте запись во вкладке «Заметки»</Hint>}
      </Fold>
      {old && (
        <Fold title="История" initial={false}>
          {d.history
            .filter((a) => a.id === id)
            .map((a, j) => (
              <Hint key={j}>
                {new Date(a.at).toLocaleString("ru-RU")} ·{" "}
                {statuses[a.status] || "Удалено"}
              </Hint>
            ))}
        </Fold>
      )}
      <Button on={save}>{old ? "Сохранить" : "Добавить в план"}</Button>
      {old && (
        <Button
          red
          on={() => {
            if (
              change((a) => {
                put(a, { ...old, deleted: true });
              }, "Задача удалена")
            )
              back();
          }}
        >
          Удалить задачу
        </Button>
      )}
    </Page>
  );
}
function HLimit() {
  return (
    <T b={2}>Все места заняты. Выберите другую дату или сохраните идею.</T>
  );
}
