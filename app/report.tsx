import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Page,
  T,
  Hint,
  H,
  Button,
  Field,
  Row,
  Card,
  Tap,
  Ring,
  Fold,
  DateField,
  useC,
  back,
} from "../src/ui";
import { Metric, Graph } from "../src/Charts";
import { comparison } from "../src/Charts";
import { period, caption, add, short, weekday, label } from "../src/dates";
import { usePlan, change, selectDay, useIndex, toast } from "../src/store";
import {
  stats,
  done,
  active,
  average,
  grade,
  pct,
  put,
  locked,
  span,
  series,
  weighted,
} from "../src/engine";
import { newNote, statuses, Task } from "../src/types";
function Remaining({ t }: { t: Task }) {
  const { data: d, today } = usePlan(),
    [open, show] = useState(false),
    [dest, to] = useState(add(today, 1)),
    c = useC();
  function move(day: string) {
    if (day <= t.day || day < today)
      return toast("Выберите более позднюю дату");
    if (
      change(
        (a) => {
          put(a, { ...t, day, deadline: t.deadline < day ? "" : t.deadline });
        },
        "Перенесено на " + label(day),
      )
    )
      show(false);
  }
  const wasMoved = d.tasks.some((x) => x.source === t.id && !x.deleted);
  return (
    <View style={{ gap: 10 }}>
      <Tap disabled={!active(t) || wasMoved} on={() => show(!open)}>
        <Row>
          <T flex>{t.title}</T>
          <T color={c.bright} size={13}>
            {wasMoved
              ? "Перенесено"
              : open
                ? "Скрыть"
                : t.status >= 3
                  ? statuses[t.status]
                  : "Действия"}
          </T>
        </Row>
      </Tap>
      {open && (
        <>
          <Button minor on={() => move(add(today, 1))}>
            Перенести на завтра
          </Button>
          <DateField title="Другая дата" v={dest} on={to} />
          <Button minor on={() => move(dest)}>
            Перенести на {label(dest)}
          </Button>
          <Button
            minor
            on={() => {
              change(
                (a) =>
                  a.notes.unshift({
                    ...newNote(t.day),
                    title: t.title,
                    body: t.body,
                    checks: t.subs,
                  }),
                "Сохранено в заметках",
              );
              show(false);
            }}
          >
            В заметки
          </Button>
          {!locked(d, t) && (
            <Button
              red
              on={() => {
                change((a) => {
                  put(a, { ...t, status: 4 });
                }, "Задача отменена");
                show(false);
              }}
            >
              Отменить задачу
            </Button>
          )}
          <Button minor on={() => show(false)}>
            Оставить невыполненной
          </Button>
        </>
      )}
    </View>
  );
}
export default function ReportPage() {
  const { day, week } = useLocalSearchParams<{ day: string; week: string }>(),
    { data: d, today } = usePlan(),
    i = useIndex(),
    c = useC(),
    w = week === "1",
    p = w ? 1 : 0,
    s = day || today;
  const ds = period(s, p, d.prefs.week),
    key = ds[0],
    table = w ? "weekly" : "daily",
    r = d[table][key],
    a = stats(d, i, ds, today),
    prev = stats(d, i, period(s, p, d.prefs.week, -1), today),
    [rating, motivation, col] = grade(a.score);
  const [mood, rate] = useState(r?.mood || 0),
    [texts, write] = useState(r?.texts || []),
    notes = d.notes.filter((n) => !n.folder && ds.includes(n.day)),
    awards = Object.keys(d.awards).filter((k) => ds.includes(d.awards[k]));
  const questions = w
    ? [
        "Главное достижение недели",
        "Что получилось хорошо?",
        "Что мешало выполнять задачи?",
        "Что я хочу изменить на следующей неделе?",
      ]
    : [
        "Что сегодня получилось?",
        "Что можно было сделать лучше?",
        "Что важно сделать завтра?",
      ];
  const avg = average(ds.map((x) => d.daily[x]?.mood || null)),
    run = (day: string) => series(i, span(d, day), day).run;
  function save() {
    return change((data) => {
      data[table][key] = { ...r, mood, texts, saved: true, score: a.score };
    }, "Отчёт сохранён");
  }
  return (
    <Page title={w ? "Итоги недели" : "Итоги дня"}>
      <T center b={2} size={18}>
        {caption(ds)}
      </T>
      <Card style={{ alignItems: "center" }}>
        <Ring value={a.score} size={154} />
        <T b={2} color={c[col]}>
          {rating}
        </T>
        <Hint>{motivation}</Hint>
        <Hint>{comparison(a.score, prev.score)}</Hint>
      </Card>
      <Card>
        <Metric name="Выполнено" value={a.finished + " из " + a.all.length} />
        <Metric name="Перенесено" value={a.moved} />
        {w ? (
          <>
            {["Главная цель", "Приоритеты", "Ежедневные задачи"].map(
              (name, k) => (
                <Metric
                  key={k}
                  name={name}
                  value={pct(weighted(a.all.filter((t) => t.kind === k)))}
                />
              ),
            )}
            <Metric
              name="Лучший день"
              value={a.top ? short[weekday(a.top.a)] : "—"}
            />
            <Metric
              name="Среднее настроение"
              value={avg ? avg.toFixed(1) + " / 5" : "—"}
            />
            {d.prefs.game && !!awards.length && <T>{awards.join(" · ")}</T>}
          </>
        ) : (
          d.prefs.game &&
          s <= today && (
            <Metric name="Серия" value={run(add(s, -1)) + " → " + run(s)} />
          )
        )}
      </Card>
      {w && <Graph ds={ds} />}
      {!!a.finished && (
        <Card>
          <H>Выполнено</H>
          {a.all.filter(done).map((t) => (
            <T key={t.id} color={c.bright}>
              ✓ {t.title}
            </T>
          ))}
        </Card>
      )}
      {a.finished < a.all.length && (
        <Card>
          <H>Не завершено</H>
          {a.all
            .filter((t) => !done(t))
            .map((t) => (
              <Remaining key={t.id} t={t} />
            ))}
        </Card>
      )}
      {!!notes.length && (
        <Fold title="Заметки">
          {notes.map((n) => (
            <Tap
              key={n.id}
              on={() =>
                router.push({ pathname: "/note", params: { id: n.id } })
              }
            >
              <T lines={2}>{n.title || n.body}</T>
            </Tap>
          ))}
        </Fold>
      )}
      {!w && (
        <Card>
          <H>Как настроение?</H>
          <Row>
            {[1, 2, 3, 4, 5].map((x) => (
              <Tap
                key={x}
                on={() => rate(x)}
                style={{
                  flex: 1,
                  paddingVertical: 13,
                  backgroundColor: x === mood ? c.green : c.soft,
                  borderRadius: 14,
                }}
              >
                <T center b={2} color={x === mood ? c.ink : c.text}>
                  {x}
                </T>
              </Tap>
            ))}
          </Row>
          <Row style={{ justifyContent: "space-between" }}>
            <Hint>Тяжело</Hint>
            <Hint>Прекрасно</Hint>
          </Row>
        </Card>
      )}
      {questions.map((v, j) => (
        <Field
          key={j}
          title={v}
          placeholder="Ваш ответ"
          multiline
          value={texts[j] || ""}
          onChangeText={(x) => {
            const next = questions.map((_, k) => texts[k] || "");
            next[j] = x;
            write(next);
          }}
        />
      ))}
      <Button
        on={() => {
          if (save()) back();
        }}
      >
        Сохранить итоги
      </Button>
      {w && (
        <Button
          minor
          on={() => {
            if (save()) {
              selectDay(add(key, 7));
              router.replace("/calendar");
            }
          }}
        >
          Запланировать следующую неделю
        </Button>
      )}
    </Page>
  );
}
