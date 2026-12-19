import { View } from "react-native";
import { X, Plus } from "lucide-react-native";
import { Task } from "./types";
import { useC, Row, Tick, Field, Tap, T } from "./ui";
export function Checks({
  items,
  on,
}: {
  items: Task["subs"];
  on: (v: Task["subs"]) => void;
}) {
  const c = useC();
  return (
    <>
      {items.map((a, j) => (
        <Row key={j} gap={4}>
          <Tick
            title={a.title}
            value={a.done}
            on={() =>
              on(items.map((x, k) => (k === j ? { ...x, done: !x.done } : x)))
            }
          />
          <View style={{ flex: 1 }}>
            <Field
              value={a.title}
              placeholder="Название пункта"
              onChangeText={(title) =>
                on(items.map((x, k) => (k === j ? { ...x, title } : x)))
              }
            />
          </View>
          <Tap
            label="Удалить пункт"
            on={() => on(items.filter((_, k) => k !== j))}
          >
            <X color={c.muted} size={19} />
          </Tap>
        </Row>
      ))}
      <Tap on={() => on([...items, { title: "", done: false }])}>
        <Row style={{ paddingVertical: 8 }}>
          <Plus color={c.green} size={20} />
          <T color={c.bright}>Добавить пункт</T>
        </Row>
      </Tap>
    </>
  );
}
