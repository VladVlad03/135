import { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { Flame, Moon, ArrowRight } from "lucide-react-native";
import {
  Page,
  Row,
  T,
  Card,
  Tap,
  Logo,
  Avatar,
  Hint,
  Button,
  Ring,
  useC,
  Field,
  Art,
} from "../src/ui";
import { WeekStrip, Lists, swipe } from "../src/Tasks";
import { Heat, report } from "../src/Charts";
import { usePlan, useIndex, change, selectDay } from "../src/store";
import { full, add, iso, start } from "../src/dates";
import { count, grade, series, span, put } from "../src/engine";
import { blank } from "../src/types";
import { Preferences } from "../src/Preferences";
function Intro() {
  const c = useC(),
    [step, go] = useState(0),
    [titles, fill] = useState<string[]>(Array(9).fill(""));
  function finish(skip = false) {
    change((d) => {
      if (!skip)
        titles.forEach((v, j) => {
          if (v.trim())
            put(d, {
              ...blank(iso(), !j ? 0 : j < 4 ? 1 : 2),
              title: v,
              order: j,
            });
        });
      d.ready = true;
    });
  }
  return (
    <Page key={step}>
      <Row style={{ justifyContent: "space-between", paddingVertical: 12 }}>
        {step ? (
          <Tap on={() => go(step - 1)}>
            <Hint>Назад</Hint>
          </Tap>
        ) : (
          <View />
        )}
        <Row gap={6}>
          {[0, 1, 2, 3].map((j) => (
            <View
              key={j}
              style={{
                width: j === step ? 20 : 6,
                height: 6,
                borderRadius: 4,
                backgroundColor: j === step ? c.green : c.line,
              }}
            />
          ))}
        </Row>
        <Tap on={() => finish(true)}>
          <T color={c.muted} size={14}>
            Пропустить
          </T>
        </Tap>
      </Row>
      {step === 0 ? (
        <View style={{ flex: 1, justifyContent: "center", gap: 24 }}>
          <View style={{ alignSelf: "center" }}>
            <Logo size={84} />
          </View>
          <Art />
          <View>
            <T center b={3} size={29}>
              Одна цель.
            </T>
            <T center b={3} size={29}>
              Три приоритета.
            </T>
            <T center b={3} size={26} color={c.bright}>
              Пять шагов каждый день.
            </T>
          </View>
        </View>
      ) : step === 1 ? (
        <View style={{ flex: 1, justifyContent: "center", gap: 18 }}>
          <T size={30} b={3}>
            Как устроен план
          </T>
          {[
            "Главная цель недели",
            "Важные задачи недели",
            "Ежедневные задачи",
          ].map((x, j) => (
            <Card key={x}>
              <Row gap={20}>
                <T b={3} size={46} color={c.bright}>
                  {1 + j * 2}
                </T>
                <View style={{ flex: 1, gap: 6 }}>
                  <T b={2} size={18}>
                    {x}
                  </T>
                  <Hint>
                    {
                      [
                        "Что приблизит вас к большой цели?",
                        "Выберите до трёх приоритетов.",
                        "Запланируйте до пяти небольших шагов.",
                      ][j]
                    }
                  </Hint>
                </View>
              </Row>
            </Card>
          ))}
          <Hint>Свободные места можно оставить на потом.</Hint>
        </View>
      ) : step === 2 ? (
        <>
          <T b={3} size={29}>
            В вашем ритме
          </T>
          <Preferences intro />
        </>
      ) : (
        <>
          <T b={3} size={29}>
            Ваш первый план
          </T>
          <Hint>Заполните только те строки, которые вам нужны.</Hint>
          {titles.map((v, j) => (
            <Field
              key={j}
              title={
                j === 0
                  ? "Цель недели"
                  : j === 1
                    ? "Приоритеты недели"
                    : j === 4
                      ? "Сегодня"
                      : undefined
              }
              value={v}
              placeholder={
                j === 0
                  ? "Главная цель"
                  : j < 4
                    ? "Приоритет " + j
                    : "Шаг " + (j - 3)
              }
              onChangeText={(x) =>
                fill(titles.map((z, k) => (j === k ? x : z)))
              }
            />
          ))}
        </>
      )}
      <Button
        icon={<ArrowRight color={c.ink} size={20} />}
        on={() => (step === 3 ? finish() : go(step + 1))}
      >
        {["Начать", "Далее", "К планированию", "Сохранить план"][step]}
      </Button>
    </Page>
  );
}
export default function Home() {
  const { data: d, selected: s, today } = usePlan(),
    c = useC(),
    i = useIndex(),
    width = useWindowDimensions().width;
  if (!d.ready) return <Intro />;
  const h = new Date().getHours(),
    g =
      h < 5
        ? "Доброй ночи"
        : h < 12
          ? "Доброе утро"
          : h < 18
            ? "Добрый день"
            : "Добрый вечер",
    p = i.score(s),
    arr = i.day(s),
    n = count(arr),
    [rating, motivation, col] = grade(p);
  return (
    <Page tab={0}>
      <Row style={{ justifyContent: "space-between" }}>
        <Logo size={31} />
        <Row gap={14}>
          {d.prefs.game && (
            <Row gap={5}>
              <Flame color={c.green} size={21} />
              <T b={2} color={c.bright}>
                {series(i, span(d, today), today).run}
              </T>
            </Row>
          )}
          <Avatar />
        </Row>
      </Row>
      <View style={{ gap: 4 }}>
        <T size={28} b={3}>
          {g}
          {d.prefs.name ? ", " + d.prefs.name : ""}!
        </T>
        <Row>
          <T flex size={15} color={c.muted}>
            {full(s)}
          </T>
          {s !== today && (
            <Tap on={() => selectDay(today)}>
              <T color={c.bright} size={14}>
                Сегодня
              </T>
            </Tap>
          )}
        </Row>
      </View>
      <WeekStrip />
      <GestureDetector gesture={swipe((dir) => selectDay(add(s, dir)))}>
        <View>
          <Card>
            <Row gap={16}>
              <Ring value={p} size={width < 365 ? 100 : 122} />
              <View style={{ flex: 1, gap: 6 }}>
                <T size={14} b={2} color={c[col]}>
                  {rating}
                </T>
                <T size={18} b={2}>
                  {arr.length
                    ? "Выполнено " + n + " из " + arr.length
                    : i.rest(s)
                      ? "День отдыха"
                      : "План на день"}
                </T>
                {!!arr.length && <Hint>Осталось · {arr.length - n}</Hint>}
                <Hint>{motivation}</Hint>
              </View>
            </Row>
          </Card>
        </View>
      </GestureDetector>
      {s === today && new Date().toTimeString().slice(0, 5) >= d.prefs.pm && (
        <>
          {!d.daily[s]?.saved && (
            <Button on={() => report(s)}>Подвести итоги дня</Button>
          )}
          {add(start(today, d.prefs.week), 6) === today &&
            !d.weekly[start(today, d.prefs.week)]?.saved && (
              <Button minor on={() => report(s, true)}>
                Подвести итоги недели
              </Button>
            )}
        </>
      )}
      <Lists day={s} />
      <Heat anchor={today} />
      <Button
        minor
        icon={<Moon size={18} color={c.green} />}
        on={() => report(s)}
      >
        {d.daily[s]?.saved ? "Посмотреть итоги дня" : "Подвести итоги дня"}
      </Button>
      <Button minor on={() => report(s, true)}>
        Итоги недели
      </Button>
    </Page>
  );
}
