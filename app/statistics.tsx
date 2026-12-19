import { useState } from "react";
import { View } from "react-native";
import {
  Page,
  Card,
  T,
  H,
  Hint,
  Arrows,
  Row,
  Ring,
  Seg,
  Bar,
  Button,
  Tap,
  useC,
} from "../src/ui";
import { comparison, Graph, Heat, Metric, report } from "../src/Charts";
import { usePlan, useIndex } from "../src/store";
import { stats, grade, pct, span, series } from "../src/engine";
import { period, caption, weekday, long } from "../src/dates";
export default function Statistics() {
  const { today, data: d, selected: s } = usePlan(),
    i = useIndex(),
    c = useC(),
    [p, mode] = useState(1),
    [offset, move] = useState(0),
    [details, show] = useState(false);
  const ds = period(s, p, d.prefs.week, offset),
    a = stats(d, i, ds, today),
    prev = stats(d, i, period(s, p, d.prefs.week, offset - 1), today);
  const [rating, motivation, col] = grade(a.score),
    top = a.top,
    dsAll = span(d, today);
  return (
    <Page title="Статистика" tab={3}>
      <Seg
        list={["День", "Неделя", "Месяц", "Год"]}
        v={p}
        on={(v) => {
          mode(v);
          move(0);
        }}
      />
      <Arrows on={(n) => move(offset + n)}>
        <T b={2}>{caption(ds)}</T>
      </Arrows>
      <Card>
        <Tap label="Подробности прогресса" on={() => show(!details)}>
          <Row gap={16}>
            <Ring value={a.score} />
            <View style={{ flex: 1, gap: 6 }}>
              <Hint>
                {ds[ds.length - 1] < today
                  ? "Итог периода"
                  : "Текущий прогресс"}
              </Hint>
              <T size={17} b={2} color={c[col]}>
                {rating}
              </T>
              <Hint>{motivation}</Hint>
            </View>
          </Row>
        </Tap>
        <Bar v={a.score} />
        <Hint>{comparison(a.score, prev.score)}</Hint>
        {details && (
          <T size={14}>
            {
              [
                "Доля выполненных ежедневных задач.",
                "Цель — 40%, приоритеты — 30%, шаги — 30%. Пустые категории исключены.",
                "Средний результат дней с планом.",
                "Средний результат дней с планом.",
              ][p]
            }
          </T>
        )}
      </Card>
      <Card>
        <Metric name="Выполнено" value={a.finished + " из " + a.all.length} />
        <Metric name="Перенесено" value={a.moved} />
        <Metric
          name="Не выполнено без переносов"
          value={a.all.length - a.finished - a.moved}
        />
        {p > 0 && <Metric name="Главные цели" value={pct(a.goals)} />}
        <Metric name="Средний день" value={pct(a.mean)} />
        {p > 1 && <Metric name="Средняя неделя" value={pct(a.wm)} />}
        <Metric
          name="Лучший день недели"
          value={top ? long[weekday(top.a)] : "—"}
        />
        {d.prefs.game && (
          <Metric
            name="Лучшая серия за всё время"
            value={series(i, dsAll, today).best}
          />
        )}
      </Card>
      {p < 2 && (
        <Button minor on={() => report(ds[0], p === 1)}>
          Открыть отчёт
        </Button>
      )}
      {top &&
        top.n >= 3 &&
        a.buckets.filter((x) => x.n >= 3 && x.value! < top.value!).length >=
          3 && (
          <Card>
            <H>Наблюдение</H>
            <T>
              Лучший средний результат — {long[weekday(top.a)].toLowerCase()} (
              {pct(top.value)}). В выборке {top.n} дн.
            </T>
          </Card>
        )}
      <Graph ds={ds} key={ds[0] + p} />
      <Heat annual anchor={ds[0]} key={ds[0]} />
    </Page>
  );
}
