import type { Interval } from "./types";

export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Returns an error message in Spanish, or null when the day is valid. */
export function validateDay(intervals: Interval[]): string | null {
  const sorted = [...intervals].sort((a, b) => a.start.localeCompare(b.start));
  for (let i = 0; i < sorted.length; i++) {
    const { start, end } = sorted[i];
    if (!start || !end || start >= end) return "La hora de fin debe ser posterior a la de inicio.";
    if (i > 0 && start < sorted[i - 1].end) return "Los tramos no pueden solaparse.";
  }
  return null;
}
