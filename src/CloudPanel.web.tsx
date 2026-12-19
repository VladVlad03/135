import { useState } from "react";
import { Card, T, Hint, Button, Field, Tap, useC } from "./ui";
import { Cloud, ChevronDown, ChevronUp } from "lucide-react-native";
import { Row } from "./ui";
import { login, useStatus, runSync, unlink } from "./services/autoSync.web";
export { startSync } from "./services/autoSync.web";
export function disconnectBeforeReplace() {
  unlink(true);
}
export function CloudPanel() {
  const c = useC(),
    s = useStatus(),
    [open, show] = useState(false);
  const url = process.env.EXPO_PUBLIC_135_URL || "https://toavlullzsxdologynvn.supabase.co",
    api = process.env.EXPO_PUBLIC_135_PUBLISHABLE || "sb_publishable_Jb7sR6aBfNi5ZAufE611Gw_pzWmPZZg",
    [email, user] = useState(""),
    [password, pass] = useState("");
  const I = open ? ChevronUp : ChevronDown;
  return (
    <Card>
      <Tap on={() => show(!open)}>
        <Row>
          <Cloud color={c.bright} size={22} />
          <T flex b={2} size={17}>
            Синхронизация задач
          </T>
          <I color={c.muted} size={19} />
        </Row>
      </Tap>
      <Hint>{s.connected ? s.email : "Supabase · не подключено"}</Hint>
      {!!s.message && (
        <T
          size={14}
          color={s.message.startsWith("Синхронизировано") ? c.bright : c.text}
        >
          {s.message}
        </T>
      )}
      {s.connected ? (
        <>
          {!!s.conflicts.length && (
            <>
              {s.conflicts.map((x, j) => (
                <T b={2} key={j}>
                  {x}
                </T>
              ))}
              <Button minor on={() => void runSync("local")}>
                Взять версии с устройства
              </Button>
              <Button minor on={() => void runSync("remote")}>
                Взять версии из облака
              </Button>
            </>
          )}
          {open && (
            <>
              <Hint>
                Проверяем изменения каждые 15 секунд, пока приложение открыто.
                Выход оставит задачи на этом устройстве.
              </Hint>
              <Button on={() => void runSync()}>
                {s.busy ? "Проверяем…" : "Синхронизировать сейчас"}
              </Button>
              <Button minor on={() => unlink()}>
                Отключить и выйти
              </Button>
            </>
          )}
        </>
      ) : (
        open && (
          <>
            <Hint>
              Войдите в один аккаунт «135» на телефоне и компьютере.
            </Hint>
            <Field
              title="Почта пользователя"
              autoComplete="username"
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              value={email}
              onChangeText={user}
            />
            <Field
              title="Пароль пользователя"
              autoComplete="current-password"
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={pass}
            />
            <Hint>
              При входе задачи, включая удалённые, их описания, подзадачи и
              историю статусов, объединим с данными аккаунта. Заметки и отчёты
              останутся здесь. Используйте личное устройство.
            </Hint>
            <Button
              on={() => {
                if (!s.busy) {
                  void login(url, api, email, password);
                  pass("");
                }
              }}
            >
              {s.busy ? "Подключаем…" : "Войти и объединить задачи"}
            </Button>
          </>
        )
      )}
    </Card>
  );
}
