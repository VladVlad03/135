export const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d = new Date()) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const date = (s: string) => new Date(s + "T12:00:00");
export function add(s: string, n: number) {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export const weekday = (s: string) => date(s).getDay();
export const start = (s: string, w = 1) => add(s, -((weekday(s) - w + 7) % 7));
export const days = (s: string, n: number) =>
  Array.from({ length: n }, (_, i) => add(s, i));
export const short = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
export const long = [
  "Воскресенье",
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];
export const months =
  "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(
    " ",
  );
export const label = (s: string) =>
  date(s).getDate() +
  " " +
  "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(
    " ",
  )[date(s).getMonth()];
export const full = (s: string) => long[weekday(s)] + ", " + label(s);
export function period(s: string, p: number, w: number, delta = 0) {
  const d = date(s);
  if (p < 2)
    return days(add(p ? start(s, w) : s, delta * (p ? 7 : 1)), p ? 7 : 1);
  const y = d.getFullYear(),
    m = d.getMonth();
  if (p === 2)
    return days(
      iso(new Date(y, m + delta, 1, 12)),
      new Date(y, m + delta + 1, 0).getDate(),
    );
  return days(
    y + delta + "-01-01",
    new Date(y + delta, 1, 29).getMonth() === 1 ? 366 : 365,
  );
}
export function caption(ds: string[]) {
  let d = date(ds[0]);
  return ds.length === 1
    ? full(ds[0])
    : ds.length === 7
      ? label(ds[0]) + " – " + label(ds[6])
      : ds.length < 32
        ? months[d.getMonth()] + " " + d.getFullYear()
        : String(d.getFullYear());
}
