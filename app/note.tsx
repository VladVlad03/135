import { useState } from "react";
import { View, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Pin, Bold, Italic, Heading, Eye, Pencil } from "lucide-react-native";
import {
  Page,
  T,
  Tap,
  Field,
  Card,
  Row,
  Button,
  DateField,
  Hint,
  Fold,
  Tick,
  back,
  useC,
} from "../src/ui";
import { Checks } from "../src/Checks";
import { newNote, Note } from "../src/types";
import { usePlan, change } from "../src/store";
import { locked } from "../src/engine";
import { iso } from "../src/dates";
export default function NotePage() {
  const { id, day } = useLocalSearchParams<{ id: string; day: string }>(),
    d = usePlan((s) => s.data),
    c = useC();
  const [draft, set] = useState(
      () => d.notes.find((a) => a.id === id) || newNote(day || iso()),
    ),
    [preview, read] = useState(false),
    [range, locate] = useState({ start: 0, end: 0 });
  const n = d.notes.find((v) => v.id === draft.id) || draft;
  function patch(a: Partial<Note>) {
    const v = { ...n, ...a, changed: Date.now() };
    if (
      !id &&
      !v.body &&
      !v.title &&
      !v.checks.length &&
      !d.notes.some((x) => x.id === v.id)
    ) {
      set(v);
      return;
    }
    change(
      (data) => {
        data.notes = [v, ...data.notes.filter((x) => x.id !== n.id)];
      },
      a.folder !== undefined ? "Заметка перемещена" : "",
      false,
    );
  }
  function format(j: number) {
    const mark = ["**", "_", "# "][j],
      { start, end } = range;
    patch({
      body:
        n.body.slice(0, start) +
        mark +
        (n.body.slice(start, end) || "Текст") +
        (j === 2 ? "" : mark) +
        n.body.slice(end),
    });
  }
  return (
    <Page
      title="Заметка"
      action={
        <Tap label="Закрепить" on={() => patch({ pin: !n.pin })}>
          <Pin color={n.pin ? c.green : c.muted} size={24} />
        </Tap>
      }
    >
      <Field
        placeholder="Заголовок"
        value={n.title}
        onChangeText={(title) => patch({ title })}
      />
      <Row gap={22}>
        {[Bold, Italic, Heading].map((Icon, j) => (
          <Tap
            key={j}
            label={["Жирный", "Курсив", "Заголовок"][j]}
            on={() => {
              format(j);
              read(false);
            }}
          >
            <Icon color={c.muted} size={20} />
          </Tap>
        ))}
        <View style={{ flex: 1 }} />
        <Tap label="Просмотр" on={() => read(!preview)}>
          {preview ? <Pencil color={c.green} /> : <Eye color={c.green} />}
        </Tap>
      </Row>
      {preview ? (
        <Card>
          {n.body.split("\n").map((line, j) => (
            <T
              key={j}
              b={line.startsWith("# ") ? 3 : 0}
              size={line.startsWith("# ") ? 22 : 16}
            >
              {line
                .replace(/^# /, "")
                .split(/(\*\*.+?\*\*|_.+?_)/g)
                .map((part, k) =>
                  part.startsWith("**") ? (
                    <T key={k} b={3}>
                      {part.slice(2, -2)}
                    </T>
                  ) : part.startsWith("_") ? (
                    <Text key={k} style={{ fontStyle: "italic" }}>
                      {part.slice(1, -1)}
                    </Text>
                  ) : (
                    part
                  ),
                )}
            </T>
          ))}
        </Card>
      ) : (
        <Field
          autoFocus={!id}
          style={{ minHeight: 178 }}
          multiline
          placeholder="Запишите мысль…"
          value={n.body}
          onSelectionChange={(e) => locate(e.nativeEvent.selection)}
          onChangeText={(body) => patch({ body })}
        />
      )}
      <Hint>
        {d.notes.some((a) => a.id === n.id)
          ? "Сохранено на устройстве"
          : "Сохранится автоматически"}
      </Hint>
      <Checks items={n.checks} on={(checks) => patch({ checks })} />
      <Field
        title="Категория"
        value={n.category}
        onChangeText={(category) => patch({ category })}
      />
      <Field
        title="Теги"
        placeholder="Через запятую"
        value={n.tags}
        onChangeText={(tags) => patch({ tags })}
      />
      <DateField
        v={n.day}
        optional
        on={(day) => patch({ day })}
        title="Привязать ко дню"
      />
      {d.notes.some((x) => x.id === n.id) && (
        <>
          <Fold title="Связанные задачи" initial={false}>
            {d.tasks
              .filter((t) => !t.deleted && (!locked(d, t) || t.note === n.id))
              .map((t) => (
                <Row key={t.id}>
                  <Tick
                    title={t.title}
                    value={t.note === n.id}
                    on={() =>
                      change((a) => {
                        a.tasks.find((v) => v.id === t.id)!.note =
                          t.note === n.id ? "" : n.id;
                      }, "Связь обновлена")
                    }
                  />
                  <T flex>
                    {t.title} · {t.day}
                  </T>
                </Row>
              ))}
            {!d.tasks.length && <Hint>Сначала добавьте задачу</Hint>}
          </Fold>
          <Button
            on={() =>
              router.push({
                pathname: "/task",
                params: {
                  kind: 2,
                  note: n.id,
                  day: n.day >= iso() ? n.day : iso(),
                },
              })
            }
          >
            Создать задачу из заметки
          </Button>
          <Button
            minor
            on={() => {
              patch({ folder: n.folder ? 0 : 1 });
              back();
            }}
          >
            {n.folder ? "Восстановить" : "В архив"}
          </Button>
          {n.folder !== 2 && (
            <Button
              red
              on={() => {
                patch({ folder: 2 });
                back();
              }}
            >
              В корзину
            </Button>
          )}
        </>
      )}
    </Page>
  );
}
