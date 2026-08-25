import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 1000 * 60 * 60 * 24 * 365],
  ["month", 1000 * 60 * 60 * 24 * 30],
  ["week", 1000 * 60 * 60 * 24 * 7],
  ["day", 1000 * 60 * 60 * 24],
  ["hour", 1000 * 60 * 60],
  ["minute", 1000 * 60],
];

const rtf = new Intl.RelativeTimeFormat("pl", { numeric: "auto" });

/** Zwraca opis relatywny w stylu "12 min temu" / "3 dni temu". */
export function timeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);

  if (abs < 60_000) return "przed chwilą";

  for (const [unit, ms] of RELATIVE_UNITS) {
    if (abs >= ms || unit === "minute") {
      const value = Math.round(diff / ms);
      return rtf.format(value, unit);
    }
  }
  return rtf.format(Math.round(diff / 60000), "minute");
}

export function daysAgo(date: Date | string): number {
  const d = typeof date === "string" ? new Date(date) : date;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric" }).format(d);
}

export function formatPct(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(n)) return "—";
  return `${Math.round(n * 10) / 10}%`.replace(".0%", "%");
}

export function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/** Buduje publicznie widoczną nazwę autora pytania zgodnie z wybranym trybem. */
export function buildPublicAuthorName(
  mode: "full_name" | "first_name_initial" | "anonymous",
  name: string,
  city?: string | null,
): string {
  let base: string;
  if (mode === "anonymous") base = "Obywatel";
  else if (mode === "full_name") base = name;
  else {
    const [first, ...rest] = name.trim().split(/\s+/);
    const lastInitial = rest.length ? ` ${rest[rest.length - 1]!.charAt(0)}.` : "";
    base = `${first}${lastInitial}`;
  }
  if (mode !== "anonymous" && city) return `${base} • ${city}`;
  return base;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
