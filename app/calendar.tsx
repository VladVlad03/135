import { useState } from "react";
import {
  Page,
  Grid,
  Row,
  Card,
  Seg,
  Arrows,
  T,
  Tap,
  Hint,
  Button,
  useC,
} from "../src/ui";
import { WeekStrip, Lists, openTask } from "../src/Tasks";
import { report } from "../src/Charts";
import { period, caption, full } from "../src/dates";
import { usePlan, selectDay } from "../src/store";
export default function Calendar() {
  const { selected: s, data: d, today } = usePlan(),
    [mode, choose] = useState(2),
    c = useC();
  return (
    <Page title="Календарь" tab={1}>
      <Seg list={["День", "Неделя", "Месяц"]} v={mode} on={choose} />
      {mode === 2 ? (
        <Card>
          <Grid key={s} day={s} on={selectDay} />
          <Hint>Зелёный — выполнено, золотой — дедлайн</Hint>
        </Card>
      ) : (
        <>
          <Arrows on={(n) => selectDay(period(s, mode, d.prefs.week, n)[0])}>
            <T b={2}>{caption(period(s, mode, d.prefs.week))}</T>
          </Arrows>
          {mode === 1 && <WeekStrip />}
        </>
      )}
      <Row>
        <T b={2} flex>
          {full(s)}
        </T>
        {s !== today && (
          <Tap on={() => selectDay(today)}>
            <T color={c.bright}>Сегодня</T>
          </Tap>
        )}
      </Row>
      {d.tasks
        .filter((t) => !t.deleted && t.deadline === s)
        .map((t) => (
          <Tap key={t.id} on={() => openTask(t.day, t.kind, t.id)}>
            <T color={c.warn}>Срок · {t.title}</T>
          </Tap>
        ))}
      <Lists day={s} calendar />
      <Button on={() => report(s)} minor>
        Итоги дня
      </Button>
      <Button on={() => report(s, true)} minor>
        Итоги недели
      </Button>
    </Page>
  );
}
