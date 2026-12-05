export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export function field(form: FormData, name: string, limit = 160) {
  const raw = form.get(name);
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  return value.length <= limit ? value : "";
}

export function integer(form: FormData, name: string, minimum: number) {
  const value = field(form, name);
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= minimum && parsed <= 2147483647 ? parsed : null;
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
