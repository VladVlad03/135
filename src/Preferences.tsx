import { useState } from "react";
import { View, Platform } from "react-native";
import { T, Tap, Hint, Field, Card, Row, Toggle, Seg, useC } from "./ui";
import { short, start } from "./dates";
import { Settings } from "./types";
import { usePlan, change, toast } from "./store";
import { permission } from "./services/notify";
function Clock({
  title,
  v,
  on,
}: {
  title: string;
  v: string;
  on: (v: string) => void;
}) {
  const [str, write] = useState(v);
  return (
    <View style={{ flex: 1 }}>
      <Field
        title={title}
        value={str}
        onChangeText={write}
        maxLength={5}
        onEndEditing={() => {
          if (/^([01]\d|2[0-3]):[0-5]\d$/.test(str)) on(str);
          else {
            write(v);
            toast("Укажите время в формате 09:30");
          }
        }}
      />
    </View>
  );
}
export function Preferences({ intro = false }: { intro?: boolean }) {
  const p = usePlan((s) => s.data.prefs),
    c = useC();
  function update(a: Partial<Settings>) {
    change(
      (d) => {
        Object.assign(d.prefs, a);
        if (a.week !== undefined) {
          const groups = new Map<string, number>();
          for (const t of d.tasks.filter(
            (t) => t.kind < 2 && !t.deleted && t.status < 3,
          )) {
            const key = t.kind + start(t.day, a.week),
              used = (groups.get(key) || 0) + 1;
            if (used > (t.kind === 0 ? 1 : 3))
              throw Error(
                "При таком начале недели цели или приоритеты пересекаются. Сначала перенесите их.",
              );
            groups.set(key, used);
          }
        }
      },
      "",
      false,
    );
  }
  return (
    <>
      <Field
        title="Имя"
        maxLength={36}
        placeholder="Как к вам обращаться?"
        value={p.name}
        onChangeText={(name) => update({ name })}
      />
      <Card>
        <Hint>Оформление</Hint>
        <Seg
          list={["Тёмное", "Светлое", "Система"]}
          v={p.theme}
          on={(theme) => update({ theme })}
        />
        {[0, 1].map((j) => (
          <View key={j} style={{ gap: 8 }}>
            <Hint>{j ? "Выходные" : "Начало недели"}</Hint>
            <Row gap={4}>
              {[1, 2, 3, 4, 5, 6, 0].map((day) => {
                const sel = j ? p.rest.includes(day) : p.week === day;
                return (
                  <Tap
                    key={day}
                    on={() =>
                      update(
                        j
                          ? {
                              rest: sel
                                ? p.rest.filter((x) => x !== day)
                                : [...p.rest, day],
                            }
                          : { week: day },
                      )
                    }
                    style={{
                      flex: 1,
                      backgroundColor: sel ? c.green : c.soft,
                      paddingVertical: 12,
                      borderRadius: 12,
                    }}
                  >
                    <T center b={2} size={13} color={sel ? c.ink : c.text}>
                      {short[day]}
                    </T>
                  </Tap>
                );
              })}
            </Row>
          </View>
        ))}
      </Card>
      <Card>
        <Row>
          <Clock title="Планирование" v={p.am} on={(am) => update({ am })} />
          <Clock title="Итоги" v={p.pm} on={(pm) => update({ pm })} />
        </Row>
        {Platform.OS === "web" ? (
          <Hint>Уведомления доступны в мобильном приложении.</Hint>
        ) : (
          <Toggle
            title="Уведомления"
            v={p.notify}
            on={async (notify) => {
              if (notify && !(await permission()))
                return toast("Разрешите уведомления в настройках телефона");
              update({ notify });
            }}
          />
        )}
        {p.notify &&
          [
            "План на утро",
            "Итоги дня",
            "Начало недели",
            "Итоги недели",
            "Напоминания задач",
            "Дедлайны",
            "Оставшиеся дела",
          ].map((x, j) => (
            <Toggle
              key={x}
              title={x}
              v={p.alerts[j]}
              on={(v) =>
                update({ alerts: p.alerts.map((b, k) => (k === j ? v : b)) })
              }
            />
          ))}
      </Card>
      {!intro && (
        <Card>
          {(["motion", "haptic", "game"] as const).map((key, j) => (
            <Toggle
              key={key}
              title={["Анимации", "Вибрация", "Достижения и серии"][j]}
              v={p[key]}
              on={(v) => update({ [key]: v })}
            />
          ))}
        </Card>
      )}
    </>
  );
}
