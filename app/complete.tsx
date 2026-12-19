import { useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { state, change, set } from "../src/store";
import { active, done, toggle } from "../src/engine";
import { Page, T } from "../src/ui";
export default function Complete() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useEffect(() => {
    const { data, today } = state(),
      task = data.tasks.find(
        (t) => t.id === id && t.day === today && t.kind === 2,
      );
    if (task && active(task) && !done(task))
      change((d) => toggle(d, task), "Выполнено из виджета");
    set({ selected: today });
    router.replace("/");
  }, [id]);
  return (
    <Page>
      <T>Открываем план…</T>
    </Page>
  );
}
