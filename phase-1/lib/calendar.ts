const manilaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit"
});

export function dateKey(date: Date) {
  const parts = manilaDate.formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value;
  return part("year") + "-" + part("month") + "-" + part("day");
}

export function calendarDate(key: string) {
  return new Date(key + "T00:00:00Z");
}

export function utcDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function shiftDay(key: string, days: number) {
  const date = calendarDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return utcDateKey(date);
}
