import { useState } from "react";
import { router } from "expo-router";
import { Pin, Plus, ArrowDownUp, NotebookPen } from "lucide-react-native";
import {
  T,
  H,
  Row,
  Tap,
  Card,
  Hint,
  Button,
  Seg,
  Field,
  Page,
  useC,
} from "../src/ui";
import { usePlan } from "../src/store";
import { label, iso } from "../src/dates";
export default function Notes() {
  const { data: d, selected } = usePlan(),
    c = useC(),
    [folder, change] = useState(0),
    [q, search] = useState(""),
    [asc, sort] = useState(false);
  const arr = d.notes
    .filter(
      (n) =>
        n.folder === folder &&
        [n.title, n.body, n.tags, n.category, ...n.checks.map((x) => x.title)]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.pin) - Number(a.pin) ||
        (a.changed - b.changed) * (asc ? 1 : -1),
    );
  const open = (id = "") =>
    router.push({ pathname: "/note", params: { id, day: selected } });
  return (
    <Page tab={4} title="Заметки">
      <Field
        placeholder="Поиск по тексту, категории или тегу"
        value={q}
        onChangeText={search}
      />
      <Seg list={["Записи", "Архив", "Корзина"]} v={folder} on={change} />
      <Row>
        <Tap style={{ flex: 1 }} on={() => sort(!asc)}>
          <Row>
            <ArrowDownUp color={c.muted} size={16} />
            <Hint>{asc ? "Сначала старые" : "Сначала новые"}</Hint>
          </Row>
        </Tap>
        <Tap on={() => open()}>
          <Row gap={5}>
            <Plus color={c.green} size={18} />
            <T color={c.bright} b={2}>
              Записать
            </T>
          </Row>
        </Tap>
      </Row>
      {!arr.length && (
        <Card style={{ alignItems: "center", paddingVertical: 36 }}>
          <NotebookPen size={34} color={c.green} />
          <H>
            {q
              ? "Ничего не найдено"
              : folder
                ? "Здесь пока пусто"
                : "Место для ваших идей"}
          </H>
          {!folder && !q && (
            <Button minor on={() => open()}>
              Создать заметку
            </Button>
          )}
        </Card>
      )}
      {arr.map((n) => (
        <Tap key={n.id} on={() => open(n.id)}>
          <Card>
            <Row>
              {n.pin && <Pin size={16} color={c.green} />}
              <T flex b={2} lines={2} size={18}>
                {n.title || n.body || "Чек-лист"}
              </T>
              <Hint>{label(iso(new Date(n.changed)))}</Hint>
            </Row>
            {!!n.title && !!n.body && (
              <T lines={3} color={c.muted}>
                {n.body}
              </T>
            )}
            <Hint>
              {[
                n.category,
                n.tags,
                n.checks.length
                  ? n.checks.filter((t) => t.done).length +
                    "/" +
                    n.checks.length
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </Hint>
          </Card>
        </Tap>
      ))}
    </Page>
  );
}
