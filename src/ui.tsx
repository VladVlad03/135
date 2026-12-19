import {
  ReactNode,
  useState,
  useEffect,
  createContext,
  useContext,
} from "react";
import {
  View,
  Pressable,
  Text,
  TextInput,
  TextInputProps,
  ViewStyle,
  StyleProp,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  ChartNoAxesColumn,
  NotebookPen,
  Plus,
  House,
  UserRound,
} from "lucide-react-native";
import Animated, {
  FadeInDown,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Rect,
  Path,
  Defs,
  RadialGradient,
  Stop,
} from "react-native-svg";
import { dark, fonts, grid, scale } from "./theme";
import { set, usePlan, state } from "./store";
import {
  short,
  days,
  period,
  caption,
  start,
  date,
  iso,
  weekday,
  label,
} from "./dates";
import { pct } from "./engine";
export const Theme = createContext(dark);
export const useC = () => useContext(Theme);
export const Motion = createContext(true);
export const useMotion = () => useContext(Motion);
type Box = { children?: ReactNode; style?: StyleProp<ViewStyle>; gap?: number };
export function Row({ children, style, gap = 10 }: Box) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>
      {children}
    </View>
  );
}
export function T({
  children,
  size = 16,
  b = 0,
  color,
  center,
  flex,
  lines,
  strike = false,
}: {
  children: ReactNode;
  size?: number;
  b?: number;
  color?: string;
  center?: boolean;
  flex?: boolean;
  lines?: number;
  strike?: boolean;
}) {
  const c = useC();
  return (
    <Text
      numberOfLines={lines}
      style={{
        color: color || c.text,
        fontFamily: fonts[b],
        fontSize: size,
        letterSpacing: size >= 24 ? -0.9 : size >= 16 ? -0.3 : 0,
        lineHeight: Math.ceil(size * 1.35),
        textAlign: center ? "center" : "auto",
        flex: flex ? 1 : undefined,
        textDecorationLine: strike ? "line-through" : "none",
      }}
    >
      {children}
    </Text>
  );
}
export function Hint({ children }: { children: ReactNode }) {
  return (
    <T size={13} color={useC().muted}>
      {children}
    </T>
  );
}
export function H({ children }: { children: ReactNode }) {
  return (
    <T b={2} size={19}>
      {children}
    </T>
  );
}
export function Tap({
  on,
  hold,
  children,
  style,
  label,
  disabled,
}: Box & {
  on: () => void;
  hold?: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityLabel={label}
      onPress={on}
      onLongPress={hold}
      hitSlop={3}
      style={({ pressed }) => [style, { opacity: pressed ? 0.65 : 1 }]}
    >
      {children}
    </Pressable>
  );
}
export function Button({
  on,
  children,
  minor,
  red,
  icon,
  style,
}: {
  on: () => void;
  children: ReactNode;
  minor?: boolean;
  red?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useC();
  return (
    <Tap
      on={on}
      style={[
        {
          borderRadius: grid.button,
          padding: 14,
          minHeight: 52,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: minor || red ? c.soft : c.green,
        },
        style,
      ]}
    >
      <Row>
        {icon}
        <T center b={2} color={red ? c.red : minor ? c.text : c.ink}>
          {children}
        </T>
      </Row>
    </Tap>
  );
}
export function Card({ children, style, gap = 12 }: Box) {
  const c = useC(),
    anim = useMotion();
  return (
    <Animated.View
      entering={anim ? FadeInDown.duration(240) : undefined}
      style={[
        {
          padding: grid.card,
          backgroundColor: c.card,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: grid.radius,
          gap,
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
export function Fold({
  title,
  children,
  meta,
  initial = true,
}: {
  title: string;
  meta?: string;
  children: ReactNode;
  initial?: boolean;
}) {
  const [open, show] = useState(initial),
    c = useC(),
    I = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ gap: 10 }}>
      <Tap on={() => show(!open)}>
        <Row style={{ minHeight: 36 }}>
          <T size={19} b={2} flex>
            {title}
          </T>
          {meta && (
            <T size={14} color={c.muted}>
              {meta}
            </T>
          )}
          <I size={18} color={c.muted} />
        </Row>
      </Tap>
      {open && children}
    </View>
  );
}
export function Field({ title, ...p }: TextInputProps & { title?: string }) {
  const c = useC();
  return (
    <View style={{ gap: 6 }}>
      {title && <Hint>{title}</Hint>}
      <TextInput
        placeholderTextColor={c.muted}
        accessibilityLabel={title || p.placeholder}
        selectionColor={c.green}
        {...p}
        style={[
          {
            padding: 14,
            borderRadius: 14,
            backgroundColor: c.soft,
            color: c.text,
            fontFamily: fonts[0],
            fontSize: 16,
            minHeight: p.multiline ? 98 : 50,
            textAlignVertical: p.multiline ? "top" : "center",
          },
          p.style,
        ]}
      />
    </View>
  );
}
export function Seg({
  list,
  v,
  on,
}: {
  list: string[];
  v: number;
  on: (v: number) => void;
}) {
  const c = useC();
  return (
    <Row
      gap={3}
      style={{ backgroundColor: c.soft, borderRadius: 15, padding: 4 }}
    >
      {list.map((x, j) => (
        <Tap
          key={x}
          on={() => on(j)}
          style={{
            flex: 1,
            borderRadius: 11,
            paddingVertical: 10,
            backgroundColor: j === v ? c.card : "transparent",
          }}
        >
          <T center size={13} color={j === v ? c.bright : c.muted} b={2}>
            {x}
          </T>
        </Tap>
      ))}
    </Row>
  );
}
export function Toggle({
  title,
  v,
  on,
}: {
  title: string;
  v: boolean;
  on: (b: boolean) => void;
}) {
  const c = useC();
  return (
    <Row style={{ minHeight: 42 }}>
      <T flex>{title}</T>
      <Switch
        value={v}
        trackColor={{ true: c.green, false: c.line }}
        onValueChange={on}
      />
    </Row>
  );
}
export function Tick({
  value,
  on,
  title,
  disabled,
}: {
  value: boolean;
  on: () => void;
  title: string;
  disabled?: boolean;
}) {
  const c = useC(),
    motion = useMotion();
  return (
    <Tap
      label={(value ? "Снять отметку · " : "Выполнить · ") + title}
      disabled={disabled}
      on={on}
      style={{ padding: 5 }}
    >
      <Animated.View
        style={{
          width: 24,
          height: 24,
          justifyContent: "center",
          alignItems: "center",
          borderRadius: 8,
          borderColor: value ? c.green : c.muted,
          borderWidth: 1.6,
          backgroundColor: value ? c.green : "transparent",
          transitionDuration: motion ? 220 : 0,
        }}
      >
        {value && <Check size={17} strokeWidth={3} color={c.ink} />}
      </Animated.View>
    </Tap>
  );
}
export function Logo({
  size = 30,
  loading = false,
}: {
  size?: number;
  loading?: boolean;
}) {
  const c = useC(),
    m = useMotion();
  return (
    <View
      accessible
      accessibilityLabel="135"
      style={{ alignSelf: "flex-start" }}
    >
      <Text
        style={{
          fontFamily: fonts[3],
          color: c.text,
          fontSize: size,
          letterSpacing: -size * 0.058,
          lineHeight: size * 1.13,
        }}
      >
        135
      </Text>
      <Row gap={size * 0.054} style={{ paddingLeft: size * 0.04 }}>
        {scale.slice(2).map((v, j) => (
          <Animated.View
            entering={
              m && loading ? FadeInDown.delay(j * 120).duration(300) : undefined
            }
            key={v}
            style={{
              backgroundColor: v,
              width: size * 0.15,
              height: size * 0.15,
              borderRadius: size * 0.03,
            }}
          />
        ))}
      </Row>
    </View>
  );
}
export function Avatar() {
  const c = useC(),
    name = usePlan((s) => s.data.prefs.name);
  return (
    <Tap
      label="Профиль и настройки"
      on={() => router.push("/profile")}
      style={{
        height: 42,
        width: 42,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: c.soft,
        borderColor: c.line,
        borderWidth: 1,
      }}
    >
      {name ? (
        <T b={2}>{name.trim().slice(0, 1).toUpperCase()}</T>
      ) : (
        <UserRound color={c.text} size={21} />
      )}
    </Tap>
  );
}
export function Art({ small = false }: { small?: boolean }) {
  const heights = [
    7, 7, 6, 6, 6, 5, 4, 4, 3, 3, 4, 4, 5, 5, 4, 4, 3, 2, 2, 1, 1, 0, 0, 1, 2,
    2, 3, 3, 4, 5, 5, 5, 6,
  ];
  return (
    <View
      style={{
        width: "100%",
        maxHeight: 280,
        aspectRatio: small ? 3.5 : 1.57,
        overflow: "hidden",
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={small ? "0 94 360 102" : "0 0 360 228"}
        preserveAspectRatio="xMidYMid meet"
      >
        <Defs>
          <RadialGradient id="a" cx=".62" cy=".55" r=".55">
            <Stop offset="0" stopColor="#26A641" stopOpacity=".23" />
            <Stop offset="1" stopColor="#26A641" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={360} height={228} fill="url(#a)" />
        {Array.from({ length: 44 }, (_, j) => (
          <Rect
            key={j}
            x={12 + ((j * 97) % 332)}
            y={16 + ((j * j * 17) % 123)}
            width={j % 5 ? 2 : 4}
            height={j % 5 ? 2 : 4}
            rx={1}
            fill="#7CFF9B"
            opacity={0.15 + (j % 4) * 0.11}
          />
        ))}
        {heights.map((h, x) =>
          Array.from({ length: 13 - h }, (_, j) => {
            const a = (x * 51 + j * 17 + x * j * 13) % 11;
            return (
              <Rect
                key={x + "-" + j}
                x={x * 11}
                y={91 + (h + j) * 11}
                rx={2}
                width={9}
                height={9}
                fill={
                  scale[
                    Math.max(
                      2,
                      Math.min(
                        6,
                        6 -
                          Math.floor(j * 0.65) -
                          Math.floor(a / 5) -
                          (x < 14 ? 2 : 0),
                      ),
                    )
                  ]
                }
                opacity={Math.max(0.05, 1 - (j + h) / 13) * (x < 14 ? 0.7 : 1)}
              />
            );
          }),
        )}
        <Path
          d="M236 86V43"
          stroke="#D2FFDA"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <Path
          d="M237 43 Q248 38 257 44 T277 44 L277 64 Q267 70 257 65 T237 64Z"
          fill="#7CFF9B"
        />
        <Path
          d="M31 137 Q58 74 121 103 T211 71"
          fill="none"
          stroke="#8AFDA3"
          strokeWidth="1.5"
          strokeDasharray="3 7"
          opacity=".8"
        />
        <Circle cx="31" cy="137" r="4" fill="#7CFF9B" />
      </Svg>
    </View>
  );
}
const AC = Animated.createAnimatedComponent(Circle);
export function Ring({
  value,
  size = 124,
}: {
  value: number | null;
  size?: number;
}) {
  const c = useC(),
    m = useMotion(),
    progress = useSharedValue(0),
    r = size / 2 - 7,
    len = 2 * Math.PI * r;
  useEffect(() => {
    progress.value = withTiming(value ?? 0, { duration: m ? 300 : 0 });
  }, [value, m]);
  const props = useAnimatedProps(() => ({
    strokeDashoffset: len * (1 - progress.value / 100),
  }));
  return (
    <View
      accessible
      accessibilityLabel={pct(value)}
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={c.line}
          strokeWidth={10}
          fill="none"
        />
        <AC
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={value ? c.green : "transparent"}
          fill="none"
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={[len, len]}
          rotation="-90"
          origin={size / 2 + "," + size / 2}
          animatedProps={props}
        />
      </Svg>
      <Animated.View
        key={String(value)}
        entering={m ? FadeInDown.duration(210) : undefined}
      >
        <T
          size={value === null ? 14 : size * (value >= 100 ? 0.255 : 0.3)}
          b={3}
        >
          {value === null ? "Нет данных" : pct(value)}
        </T>
      </Animated.View>
    </View>
  );
}
export function Bar({ v }: { v: number | null }) {
  const c = useC(),
    m = useMotion();
  return (
    <View
      accessibilityLabel={pct(v)}
      style={{
        height: 7,
        borderRadius: 5,
        backgroundColor: c.line,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={{
          width: ((v || 0) + "%") as any,
          height: 7,
          borderRadius: 5,
          backgroundColor: c.green,
          transitionDuration: m ? 260 : 0,
        }}
      />
    </View>
  );
}
export function Arrows({
  children,
  on,
}: {
  children: ReactNode;
  on: (n: number) => void;
}) {
  const c = useC();
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <Tap label="Назад" style={{ padding: 8 }} on={() => on(-1)}>
        <ChevronLeft color={c.muted} size={21} />
      </Tap>
      {children}
      <Tap label="Вперёд" style={{ padding: 8 }} on={() => on(1)}>
        <ChevronRight color={c.muted} size={21} />
      </Tap>
    </Row>
  );
}
export function Grid({
  day,
  on,
  compact = false,
}: {
  day: string;
  on: (v: string) => void;
  compact?: boolean;
}) {
  const c = useC(),
    w = usePlan((s) => s.data.prefs.week),
    [at, setAt] = useState(day),
    d = usePlan((s) => s.data);
  const ds = period(at, 2, w),
    visible = days(start(ds[0], w), 42);
  return (
    <View style={{ gap: 5 }}>
      <Arrows on={(n) => setAt(period(at, 2, w, n)[0])}>
        <T b={2}>{caption(ds)}</T>
      </Arrows>
      <Row gap={0}>
        {visible.slice(0, 7).map((a) => (
          <T key={a} color={c.muted} size={12} center flex>
            {short[weekday(a)]}
          </T>
        ))}
      </Row>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {visible.map((s) => {
          const events = d.tasks.filter(
              (t) => !t.deleted && (t.day === s || t.deadline === s),
            ),
            isSelected = day === s;
          return (
            <Tap
              key={s}
              on={() => {
                setAt(s);
                on(s);
              }}
              label={s}
              style={{
                width: "14.2857%",
                minHeight: compact ? 36 : 44,
                borderRadius: 13,
                backgroundColor: isSelected ? c.green : "transparent",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
              }}
            >
              <T
                size={15}
                b={isSelected ? 3 : 1}
                color={
                  isSelected
                    ? c.ink
                    : s === iso()
                      ? c.green
                      : ds.includes(s)
                        ? c.text
                        : c.muted
                }
              >
                {date(s).getDate()}
              </T>
              {!compact && (
                <View
                  style={{
                    height: 4,
                    width: 12,
                    borderRadius: 3,
                    backgroundColor: events.length
                      ? isSelected
                        ? c.ink
                        : events.some((t) => t.deadline === s)
                          ? c.warn
                          : events.every((t) => t.status === 2)
                            ? c.green
                            : c.muted
                      : "transparent",
                  }}
                />
              )}
            </Tap>
          );
        })}
      </View>
    </View>
  );
}
export function DateField({
  title,
  v,
  on,
  optional = false,
}: {
  title: string;
  v: string;
  on: (s: string) => void;
  optional?: boolean;
}) {
  const [open, show] = useState(false),
    c = useC();
  return (
    <View style={{ gap: 6 }}>
      <Tap on={() => show(!open)}>
        <Row style={{ minHeight: 46 }}>
          <CalendarDays size={19} color={c.muted} />
          <T flex>{title}</T>
          <T color={c.bright} size={14}>
            {v ? label(v) + " " + v.slice(0, 4) : "Выбрать"}
          </T>
        </Row>
      </Tap>
      {open && (
        <>
          <Grid
            compact
            day={v || iso()}
            on={(s) => {
              on(s);
              show(false);
            }}
          />
          <Button
            minor
            on={() => {
              on(optional ? "" : iso());
              show(false);
            }}
          >
            {optional ? "Убрать дату" : "Сегодня"}
          </Button>
        </>
      )}
    </View>
  );
}
export function back() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
function Nav({ tab }: { tab: number }) {
  const c = useC();
  return (
    <Row
      gap={0}
      style={{
        backgroundColor: c.card,
        borderTopWidth: 1,
        borderColor: c.line,
        paddingTop: 10,
        paddingBottom: 8,
      }}
    >
      {[House, CalendarDays, Plus, ChartNoAxesColumn, NotebookPen].map(
        (I, j) => {
          const name = [
              "Сегодня",
              "Календарь",
              "Создать",
              "Статистика",
              "Заметки",
            ][j],
            color = j === tab ? c.green : c.muted;
          return (
            <Tap
              key={j}
              label={name}
              on={() => {
                if (j === 2) {
                  set({ adding: true });
                  return;
                }
                if (j === 0) set({ selected: state().today });
                if (tab !== j)
                  router.replace(
                    (["/", "/calendar", "", "/statistics", "/notes"] as const)[
                      j
                    ] as any,
                  );
              }}
              style={{ flex: 1, alignItems: "center", gap: 5 }}
            >
              {j === 2 ? (
                <View
                  style={{
                    backgroundColor: c.green,
                    width: 54,
                    height: 54,
                    borderRadius: 28,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Plus size={29} color={c.ink} />
                </View>
              ) : (
                <>
                  <I size={23} strokeWidth={1.8} color={color} />
                  <T b={1} size={10} center color={color}>
                    {name}
                  </T>
                </>
              )}
            </Tap>
          );
        },
      )}
    </Row>
  );
}
export function Page({
  tab,
  title,
  children,
  action,
  footer,
  plain = false,
}: {
  tab?: number;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  plain?: boolean;
}) {
  const c = useC();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        {title && (
          <Row
            style={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 10 }}
          >
            {tab === undefined && (
              <Tap label="Назад" on={back}>
                <ChevronLeft color={c.text} size={27} />
              </Tap>
            )}
            <T size={tab === undefined ? 22 : 29} b={3} flex>
              {title}
            </T>
            {action || (tab !== undefined ? <Avatar /> : null)}
          </Row>
        )}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: grid.page,
            paddingTop: 12,
            paddingBottom: 28,
            gap: 18,
            flexGrow: 1,
          }}
        >
          {children}
        </ScrollView>
        {footer}
        {tab !== undefined && <Nav tab={tab} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
