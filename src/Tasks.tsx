import { useState } from "react";
import { View, TextInput } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import { router } from "expo-router";
import {
  ChevronDown,
  ChevronUp,
  Target,
  Plus,
  ArrowUp,
  ArrowDown,
  CornerDownLeft,
  Repeat2,
} from "lucide-react-native";
import {
  Row,
  Card,
  Tap,
  Tick,
  T,
  Hint,
  Bar,
  Fold,
  useMotion,
  useC,
} from "./ui";
import { add, days, start, label, short, weekday, date } from "./dates";
import { Task, blank, limits, statuses } from "./types";
import { usePlan, change, buzz, useIndex, selectDay, toast } from "./store";
import {
  done,
  active,
  group,
  locked,
  put,
  toggle,
  fraction,
  pct,
  weighted,
} from "./engine";
import { fonts } from "./theme";
export function swipe(fn: (dir: number) => void) {
  return Gesture.Pan()
    .activeOffsetX([-24, 24])
    .failOffsetY([-15, 15])
    .runOnJS(true)
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 45) fn(e.translationX < 0 ? 1 : -1);
    });
}
export function WeekStrip() {
  const { selected: s, today, data: d } = usePlan(),
    i = useIndex(),
    c = useC(),
    w = start(s, d.prefs.week);
  return (
    <GestureDetector gesture={swipe((n) => selectDay(add(s, n * 7)))}>
      <View>
        <Row gap={5}>
          {days(w, 7).map((a) => {
            const current = a === today,
              chosen = a === s,
              p = i.score(a);
            return (
              <Tap
                key={a}
                label={a + " · " + pct(p)}
                on={() => selectDay(a)}
                style={{
                  alignItems: "center",
                  flex: 1,
                  paddingVertical: 9,
                  borderRadius: 16,
                  gap: 5,
                  backgroundColor: chosen ? c.green : "transparent",
                  borderWidth: 1,
                  borderColor: current ? c.green : "transparent",
                }}
              >
                <T size={12} b={1} color={chosen ? c.ink : c.muted}>
                  {short[weekday(a)]}
                </T>
                <T
                  size={17}
                  b={2}
                  color={chosen ? c.ink : current ? c.green : c.text}
                >
                  {date(a).getDate()}
                </T>
                <View
                  style={{
                    width: 16,
                    height: 4,
                    backgroundColor: chosen ? c.ink + "33" : c.line,
                    borderRadius: 3,
                  }}
                >
                  {p != null && (
                    <View
                      style={{
                        height: 4,
                        width: (Math.max(14, p) + "%") as any,
                        borderRadius: 3,
                        backgroundColor: chosen ? c.ink : p ? c.green : c.muted,
                      }}
                    />
                  )}
                </View>
              </Tap>
            );
          })}
        </Row>
      </View>
    </GestureDetector>
  );
}
export function openTask(day: string, kind: number, id = "") {
  router.push({ pathname: "/task", params: { day, kind, id } });
}
export function TaskRow({ t, goal = false }: { t: Task; goal?: boolean }) {
  const { data: d, selected: s, today } = usePlan(),
    c = useC(),
    [open, show] = useState(false),
    [order, sort] = useState(false);
  const edit = () => openTask(t.day, t.kind, t.id),
    fixed = locked(d, t) || !active(t),
    end = add(start(t.day, d.prefs.week), 6);
  const check = (sub = -1) => {
    if (t.day > today) return toast("Сначала перенесите задачу на сегодня");
    if (
      !fixed &&
      change(
        (a) => toggle(a, t, sub),
        done(t) ? "Снова в плане" : "План обновлён",
      )
    )
      buzz();
  };
  function shift(n: number) {
    const list = group(d, t.day, t.kind).filter(
        (x) => active(x) && done(x) === done(t),
      ),
      j = list.findIndex((x) => x.id === t.id);
    if (!list[j + n]) return;
    [list[j], list[j + n]] = [list[j + n], list[j]];
    change(
      (a) =>
        list.forEach((v, k) => (a.tasks.find((x) => x.id === v.id)!.order = k)),
      "Порядок изменён",
    );
  }
  const details = [
    t.status === 1 || t.status >= 3 ? statuses[t.status] : "",
    t.time,
    t.deadline ? "до " + label(t.deadline) : "",
    t.category,
  ]
    .filter(Boolean)
    .join("  ·  ");
  return (
    <GestureDetector gesture={swipe((n) => (n < 0 ? check() : edit()))}>
      <View style={{ gap: 10, paddingVertical: 5 }}>
        {goal && (
          <Row>
            <Target color={c.bright} size={20} />
            <T flex size={13} b={2} color={c.bright}>
              ГЛАВНАЯ ЦЕЛЬ
            </T>
            <Hint>
              {end < today
                ? "Итог"
                : end === today
                  ? "Последний день"
                  : "До " +
                    label(end) +
                    " · " +
                    (7 -
                      days(start(t.day, d.prefs.week), 7).indexOf(today) -
                      1 >
                    6
                      ? 7
                      : 6 -
                        days(start(t.day, d.prefs.week), 7).indexOf(today)) +
                    " дн."}
            </Hint>
          </Row>
        )}
        <Row gap={8}>
          <Tick
            value={done(t)}
            on={() => check()}
            disabled={fixed}
            title={t.title}
          />
          <Tap
            style={{ flex: 1, paddingVertical: 5, gap: 4 }}
            on={edit}
            hold={() => sort(!order)}
          >
            <T
              b={goal ? 2 : 1}
              size={goal ? 19 : 16}
              strike={done(t)}
              color={done(t) || !active(t) ? c.muted : c.text}
            >
              {t.title}
            </T>
            {goal && !!t.body && <Hint>{t.body}</Hint>}
            {!!details && <Hint>{details}</Hint>}
          </Tap>
          {!!(t.repeat || t.parent) && <Repeat2 size={15} color={c.muted} />}
          {!!t.subs.length && (
            <Tap label="Этапы" on={() => show(!open)}>
              <Row gap={4}>
                <Hint>
                  {t.subs.filter((x) => x.done).length}/{t.subs.length}
                </Hint>
                {open ? (
                  <ChevronUp color={c.muted} size={16} />
                ) : (
                  <ChevronDown color={c.muted} size={16} />
                )}
              </Row>
            </Tap>
          )}
        </Row>
        {order && !fixed && (
          <Row>
            <Hint>Порядок</Hint>
            <Tap on={() => shift(-1)} label="Выше">
              <ArrowUp color={c.green} />
            </Tap>
            <Tap on={() => shift(1)} label="Ниже">
              <ArrowDown color={c.green} />
            </Tap>
            <Tap on={() => sort(false)}>
              <T color={c.bright}>Готово</T>
            </Tap>
          </Row>
        )}
        {(goal || !!t.subs.length) && (
          <Row>
            <View style={{ flex: 1 }}>
              <Bar v={100 * fraction(t)} />
            </View>
            <T size={13} color={c.bright}>
              {pct(100 * fraction(t))}
            </T>
          </Row>
        )}
        {open &&
          t.subs.map((sub, j) => (
            <Row key={j} style={{ marginLeft: 22 }}>
              <Tick
                disabled={fixed}
                title={sub.title}
                value={sub.done}
                on={() => check(j)}
              />
              <T flex size={14} strike={sub.done}>
                {sub.title}
              </T>
            </Row>
          ))}
      </View>
    </GestureDetector>
  );
}
function Quick({ k, day }: { k: number; day: string }) {
  const c = useC(),
    [text, write] = useState("");
  function submit() {
    if (!text.trim()) {
      openTask(day, k);
      return;
    }
    if (
      change((d) => {
        put(d, { ...blank(day, k), title: text });
      }, "Добавлено в план")
    )
      write("");
  }
  return (
    <Row gap={6}>
      <Tap
        label="Открыть редактор"
        on={() => openTask(day, k)}
        style={{ padding: 5 }}
      >
        <Plus color={c.green} size={23} />
      </Tap>
      <TextInput
        style={{
          flex: 1,
          color: c.text,
          paddingVertical: 12,
          fontFamily: fonts[1],
          fontSize: 15,
        }}
        returnKeyType="done"
        submitBehavior="submit"
        value={text}
        onChangeText={write}
        onSubmitEditing={submit}
        placeholderTextColor={c.muted}
        placeholder={
          ["Определить цель", "Добавить приоритет", "Добавить задачу"][k]
        }
      />
      {!!text && (
        <Tap label="Добавить" on={submit}>
          <CornerDownLeft size={20} color={c.green} />
        </Tap>
      )}
    </Row>
  );
}
export function Lists({
  day,
  calendar = false,
}: {
  day: string;
  calendar?: boolean;
}) {
  const { data: d, today } = usePlan(),
    i = useIndex(),
    c = useC(),
    motion = useMotion(),
    w = weighted(i.week(day)),
    end = add(start(day, d.prefs.week), 6);
  function list(k: number) {
    const tasks = group(d, day, k),
      used = tasks.filter(active).length,
      can = k === 2 ? day >= today : end >= today;
    const inner = (
      <Card gap={6} style={{ paddingVertical: 12, paddingHorizontal: 14 }}>
        {k === 0 && !tasks.length && (
          <Row>
            <Target color={c.bright} size={21} />
            <T b={2} size={17}>
              Главная цель недели
            </T>
          </Row>
        )}
        {tasks.map((t, j) => (
          <Animated.View
            layout={motion ? LinearTransition.duration(245) : undefined}
            key={t.id}
            style={{ borderTopWidth: j ? 1 : 0, borderColor: c.line }}
          >
            <TaskRow t={t} goal={!k} />
          </Animated.View>
        ))}
        {can && used < limits[k] ? (
          <Quick key={day} k={k} day={day < today ? today : day} />
        ) : !tasks.length ? (
          <Hint>Задач не было</Hint>
        ) : null}
      </Card>
    );
    return k ? (
      <Fold
        key={k}
        title={
          k === 1
            ? "Приоритеты недели"
            : day === today
              ? "Задачи на сегодня"
              : "Задачи на день"
        }
        meta={used + "/" + limits[k]}
      >
        {inner}
      </Fold>
    ) : (
      <View key={0}>{inner}</View>
    );
  }
  return (
    <>
      {calendar && list(2)}
      <View style={{ gap: 10 }}>
        <Row>
          <T flex b={2} size={18}>
            {end < today ? "Итог недели" : "Прогресс недели"}
          </T>
          <T b={2} color={c.bright}>
            {pct(w)}
          </T>
        </Row>
        <Bar v={w} />
      </View>
      {list(0)}
      {list(1)}
      {!calendar && list(2)}
    </>
  );
}
