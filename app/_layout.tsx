import "react-native-gesture-handler";
import { startSync } from "../src/CloudPanel";
import { useEffect, useState } from "react";
import {
  View,
  Platform,
  AppState,
  useColorScheme,
  AccessibilityInfo,
  Modal,
  Pressable,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import Animated, { SlideInDown, FadeInDown } from "react-native-reanimated";
import {
  Target,
  Layers3,
  ListChecks,
  NotebookPen,
  ChevronRight,
} from "lucide-react-native";
import {
  Theme,
  Motion,
  Logo,
  Row,
  T,
  Hint,
  Tap,
  Button,
  useC,
  useMotion,
} from "../src/ui";
import { dark, light } from "../src/theme";
import { usePlan, state, set, boot, evening, toast, undo } from "../src/store";
import { iso } from "../src/dates";
import { kinds } from "../src/types";
import { schedule } from "../src/services/notify";
import { widgets } from "../src/services/widgets";
let pending = Promise.resolve();
function Overlay() {
  const { adding, toast: msg, selected, prev } = usePlan(),
    c = useC(),
    m = useMotion(),
    insets = useSafeAreaInsets();
  const close = () => set({ adding: false });
  return (
    <>
      {adding && (
        <Modal transparent onRequestClose={close}>
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              alignItems: "center",
              backgroundColor: "#01050899",
            }}
          >
            <Pressable
              accessibilityLabel="Закрыть"
              onPress={close}
              style={{ position: "absolute", inset: 0 }}
            />
            <Animated.View
              entering={m ? SlideInDown.duration(250) : undefined}
              style={{
                backgroundColor: c.card,
                width: "100%",
                maxWidth: 540,
                padding: 22,
                paddingBottom: 24 + insets.bottom,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                gap: 12,
              }}
            >
              <View
                style={{
                  height: 4,
                  width: 44,
                  borderRadius: 4,
                  alignSelf: "center",
                  backgroundColor: c.line,
                }}
              />
              <T size={24} b={3}>
                Создать
              </T>
              {[Target, Layers3, ListChecks, NotebookPen].map((Icon, j) => (
                <Tap
                  key={j}
                  on={() => {
                    close();
                    router.push({
                      pathname: j === 3 ? "/note" : "/task",
                      params: { kind: j, day: selected },
                    });
                  }}
                >
                  <Row gap={14} style={{ paddingVertical: 6 }}>
                    <View
                      style={{
                        padding: 12,
                        borderRadius: 14,
                        backgroundColor: c.tint,
                      }}
                    >
                      <Icon color={c.bright} size={22} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <T b={2}>{[...kinds, "Заметка"][j]}</T>
                      <Hint>
                        {
                          [
                            "Одна на неделю",
                            "До трёх в неделю",
                            "До пяти в день",
                            "Сохранить мысль",
                          ][j]
                        }
                      </Hint>
                    </View>
                    <ChevronRight color={c.muted} size={18} />
                  </Row>
                </Tap>
              ))}
            </Animated.View>
          </View>
        </Modal>
      )}
      {!!msg && (
        <Animated.View
          key={msg}
          entering={m ? FadeInDown.duration(230) : undefined}
          accessibilityLiveRegion="polite"
          style={{
            position: "absolute",
            bottom: 92 + insets.bottom,
            left: 16,
            right: 16,
            backgroundColor: c.soft,
            borderColor: c.line,
            borderWidth: 1,
            padding: 15,
            borderRadius: 16,
          }}
        >
          <Row>
            <T flex size={14} b={1}>
              {msg}
            </T>
            {prev && (
              <Tap on={undo}>
                <T color={c.bright} b={2} size={14}>
                  Отменить
                </T>
              </Tap>
            )}
          </Row>
        </Animated.View>
      )}
    </>
  );
}
export default function Layout() {
  const [loaded, fontError] = useFonts({
      Inter_400Regular,
      Inter_500Medium,
      Inter_600SemiBold,
      Inter_700Bold,
    }),
    [ready, show] = useState(false),
    [reduce, mute] = useState(false);
  const { data: d, fatal } = usePlan(),
    system = useColorScheme(),
    c =
      d.prefs.theme === 1 || (d.prefs.theme === 2 && system === "light")
        ? light
        : dark,
    m = d.prefs.motion && !reduce;
  useEffect(() => {
    boot(true);
    evening();
    const stopSync = startSync();
    const delay = setTimeout(() => show(true), 760);
    let zone = new Date().getTimezoneOffset();
    const check = () => {
      if (state().today !== iso() || zone !== new Date().getTimezoneOffset()) {
        zone = new Date().getTimezoneOffset();
        boot();
      }
      if (!state().fatal) evening();
    };
    const timer = setInterval(check, 15000);
    const app = AppState.addEventListener("change", (s) => {
      if (s === "active") check();
    });
    AccessibilityInfo.isReduceMotionEnabled().then(mute);
    const listener = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      mute,
    );
    return () => {
      clearTimeout(delay);
      stopSync();
      clearInterval(timer);
      app.remove();
      listener.remove();
    };
  }, []);
  useEffect(() => {
    if (!ready || fatal) return;
    const timer = setTimeout(() => {
      try {
        widgets(d);
      } catch {
        toast("Не удалось обновить виджет");
      }
      pending = pending
        .then(() => schedule(d))
        .catch(() => toast("Проверьте разрешение на уведомления"));
    }, 400);
    return () => clearTimeout(timer);
  }, [d, ready, fatal]);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#080C10" }}>
      <SafeAreaProvider>
        <Theme.Provider value={c}>
          <Motion.Provider value={m}>
            <StatusBar style={c === dark ? "light" : "dark"} />
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: Platform.OS === "web" ? 520 : undefined,
                alignSelf: "center",
                backgroundColor: c.bg,
              }}
            >
              {fatal ? (
                <View style={{ margin: 36, gap: 18 }}>
                  <T>{fatal}</T>
                  <Button on={() => boot(true)}>Повторить</Button>
                </View>
              ) : ready && (loaded || fontError) ? (
                <>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: c.bg },
                      animation: m ? "fade" : "none",
                    }}
                  />
                  <Overlay />
                </>
              ) : (
                <View
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <View>
                    <Logo size={84} loading />
                  </View>
                </View>
              )}
            </View>
          </Motion.Provider>
        </Theme.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
