import { useState, useRef } from "react";
import { View, ScrollView, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Polyline, Circle } from "react-native-svg";
import { router } from "expo-router";
import { T, H, Row, Tap, Card, Hint, Arrows, Seg, useC, useMotion } from "./ui";
import { usePlan, useIndex } from "./store";
import { scale } from "./theme";
import {
  add,
  days,
  start,
  weekday,
  short,
  months,
  date,
  label,
  period,
} from "./dates";
import { stats, count, pct, average, series, span } from "./engine";
export function report(day: string, week = false) {
  router.push({ pathname: "/report", params: { day, week: week ? "1" : "0" } });
}
export function Metric({
  name,
  value,
}: {
  name: string;
  value: string | number;
}) {
  const c = useC();
  return (
    <Row>
      <T flex size={14} color={c.muted}>
        {name}
      </T>
      <T b={2} size={15}>
        {value}
      </T>
    </Row>
  );
}
export function Heat({
  annual = false,
  anchor,
}: {
  annual?: boolean;
  anchor: string;
}) {
  const { data: d, today } = usePlan(),
    c = useC(),
    i = useIndex(),
    m = useMotion(),
    [mode, choose] = useState(0),
    [offset, move] = useState(0),
    scroll = useRef<ScrollView>(null);
  const w = d.prefs.week,
    ds = annual
      ? period(anchor, 3, w, offset)
      : days(add(start(anchor, w), -77), 84),
    first = start(ds[0], w),
    last = ds[ds.length - 1];
  const weeks = days(first, ds.length + 6).filter(
      (s) => weekday(s) === w && s <= last,
    ),
    a = stats(d, i, ds, today),
    width = useWindowDimensions().width;
  const size = annual
    ? 15
    : Math.max(9, Math.min(24, Math.floor((Math.min(width, 520) - 143) / 12)));
  const cells = weeks.map((s, j) => (
    <View key={s} style={{ gap: 3, width: size }}>
      <View style={{ height: 19, width: 48 }}>
        {(j === 0 ||
          (date(s).getDate() <= 7 && j > 1 && j < weeks.length - 1)) && (
          <T color={c.muted} size={11}>
            {months[date(j ? s : ds[0]).getMonth()].slice(0, 3)}
          </T>
        )}
      </View>
      {days(s, 7).map((day) => {
        const arr = i.day(day),
          n = count(arr),
          p = i.score(day),
          v = mode && arr.length ? 20 * n : p;
        const color =
          v == null
            ? c.soft
            : scale[
                v === 0
                  ? 1
                  : v <= 25
                    ? 2
                    : v <= 50
                      ? 3
                      : v <= 75
                        ? 4
                        : v < 100
                          ? 5
                          : 6
              ];
        return (
          <Tap
            key={day}
            label={
              day +
              " · " +
              pct(p) +
              " · выполнено " +
              n +
              (i.rest(day) ? " · выходной" : "")
            }
            disabled={day < ds[0] || day > last}
            on={() => report(day)}
            style={{
              opacity: day < ds[0] || day > last ? 0 : day > today ? 0.3 : 1,
            }}
          >
            <Animated.View
              style={{
                width: size,
                height: size,
                backgroundColor: color,
                borderRadius: 4,
                borderColor: c.text,
                borderWidth: day === today ? 1.5 : 0,
                transitionDuration: m ? 255 : 0,
              }}
            >
              {i.rest(day) && (
                <View
                  style={{
                    alignSelf: "flex-end",
                    margin: 2,
                    width: 3,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: c.muted,
                  }}
                />
              )}
            </Animated.View>
          </Tap>
        );
      })}
    </View>
  ));
  return (
    <Card gap={15}>
      <H>Активность</H>
      {annual ? (
        <Arrows on={(n) => move(offset + n)}>
          <T b={2}>{ds[0].slice(0, 4)}</T>
        </Arrows>
      ) : (
        <Hint>Последние 12 недель</Hint>
      )}
      <Seg list={["Выполнение", "Нагрузка"]} v={mode} on={choose} />
      <Row gap={5}>
        <View style={{ gap: 3, paddingTop: 22, width: 22 }}>
          {days(first, 7).map((s) => (
            <View key={s} style={{ height: size, justifyContent: "center" }}>
              <T size={10} color={c.muted}>
                {short[weekday(s)]}
              </T>
            </View>
          ))}
        </View>
        <ScrollView
          horizontal
          ref={scroll}
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => {
            if (annual && today >= ds[0] && today <= last)
              scroll.current?.scrollTo({
                x: Math.max(0, weeks.indexOf(start(today, w)) - 9) * 18,
                animated: false,
              });
          }}
          contentContainerStyle={{ gap: 3 }}
        >
          {cells}
        </ScrollView>
      </Row>
      <Row gap={4} style={{ justifyContent: "flex-end" }}>
        <T size={11} color={c.muted}>
          {mode ? "0 задач" : "Меньше"}
        </T>
        {[c.soft, ...scale.slice(1)].map((x, j) => (
          <View
            key={j}
            style={{
              width: 12,
              height: 12,
              borderRadius: 3,
              backgroundColor: x,
            }}
          />
        ))}
        <T size={11} color={c.muted}>
          {mode ? "5 задач" : "Больше"}
        </T>
      </Row>
      <Hint>• Выходной день</Hint>
      <Metric name="Выполнено задач" value={a.finished} />
      <Metric name="Средний день" value={pct(a.mean)} />
      <Metric name="Идеальных дней" value={a.perfect} />
      {d.prefs.game && (
        <>
          <Metric
            name="Текущая серия"
            value={series(i, span(d, today), today).run}
          />
          <Metric name="Рекорд за период" value={a.best} />
        </>
      )}
    </Card>
  );
}
export function Graph({ ds }: { ds: string[] }) {
  const c = useC(),
    i = useIndex(),
    { data: d, today } = usePlan(),
    [tip, show] = useState(""),
    a = stats(d, i, ds, today);
  const points =
    ds.length > 32
      ? months.map((m, j) => ({
          s: m,
          p: average(
            ds
              .filter((s) => date(s).getMonth() === j && s <= today)
              .map(i.score),
          ),
        }))
      : ds.map((s) => ({ s: label(s), p: s <= today ? i.score(s) : null }));
  const xx = (j: number) =>
    points.length === 1 ? 150 : 6 + (288 * j) / (points.length - 1);
  return (
    <Card>
      <H>По дням недели</H>
      <Row gap={7} style={{ alignItems: "flex-end" }}>
        {a.buckets.map((b) => (
          <Tap
            key={b.a}
            style={{ flex: 1, gap: 6, alignItems: "center" }}
            on={() =>
              show(
                short[weekday(b.a)] +
                  " · " +
                  pct(b.value) +
                  " · дней с планом: " +
                  b.n,
              )
            }
          >
            <T size={10} color={c.muted}>
              {b.value == null ? "—" : Math.round(b.value) + "%"}
            </T>
            <View
              style={{
                height: Math.max(4, (b.value || 0) * 0.95),
                backgroundColor: b.value ? c.green : c.line,
                width: "75%",
                borderRadius: 6,
              }}
            />
            <Hint>{short[weekday(b.a)]}</Hint>
          </Tap>
        ))}
      </Row>
      <H>Динамика</H>
      <View style={{ height: 108 }}>
        <Svg
          width="100%"
          height={108}
          viewBox="0 0 300 108"
          preserveAspectRatio="none"
        >
          {a.mean !== null && (
            <Polyline
              points={points
                .map((a, j) => (a.p == null ? "" : xx(j) + "," + (104 - a.p)))
                .join(" ")}
              stroke={c.green}
              strokeWidth={2.2}
              fill="none"
            />
          )}
          {points.map((a, j) =>
            a.p == null ? null : (
              <Circle
                key={j}
                cx={xx(j)}
                cy={104 - a.p}
                r={3.5}
                fill={c.bright}
              />
            ),
          )}
        </Svg>
        <Row gap={0} style={{ position: "absolute", inset: 0 }}>
          {points.map((a, j) => (
            <Tap
              key={j}
              label={a.s + " " + pct(a.p)}
              style={{ flex: 1, height: 105 }}
              on={() => show(a.s + " · " + pct(a.p))}
            />
          ))}
        </Row>
        {a.mean == null && (
          <View
            pointerEvents="none"
            style={{ position: "absolute", top: 42, alignSelf: "center" }}
          >
            <Hint>Пока нет данных</Hint>
          </View>
        )}
      </View>
      <Row style={{ justifyContent: "space-between" }}>
        <Hint>{points[0].s}</Hint>
        <Hint>{points[points.length - 1].s}</Hint>
      </Row>
      {!!tip && (
        <T color={c.bright} size={14}>
          {tip}
        </T>
      )}
    </Card>
  );
}

export function comparison(a: number | null, b: number | null) {
  if (a == null || b == null) return "Для сравнения нужны два периода с планом";
  const diff = Math.round(a - b);
  return diff === 0
    ? "На уровне прошлого периода"
    : (diff > 0 ? "+" : "") + diff + " п. п. к прошлому периоду";
}
