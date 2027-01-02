import type { Closure, DayHours, SlotLock } from "./types";
export const SLOT_MIN = 15; // internal lock granularity
export const DEFAULT_SLOT_INTERVAL_MIN = 60;
export function slotInterval(shop?: { slotIntervalMinutes?: number } | null): number { const v = shop?.slotIntervalMinutes; return v && [15,30,45,60,90,120].includes(v) ? v : DEFAULT_SLOT_INTERVAL_MIN; }
export function toMinutes(hhmm: string): number { const [h, m] = hhmm.split(":").map(Number); return h * 60 + (m || 0); }
export function fmt(min: number): string { return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`; }
export function dateKey(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
/** Free start times (HH:MM, shop local) for one staff member on one date. */
export function freeSlots(date: string, hours: DayHours | undefined, closures: Closure[], locks: SlotLock[], staffId: string, durationMin: number, intervalMin: number = DEFAULT_SLOT_INTERVAL_MIN): string[] {
  if (!hours || hours.closed) return [];
  if (closures.some((c) => c.date === date)) return [];
  const open = toMinutes(hours.open), close = toMinutes(hours.close);
  const bS = hours.breakStart ? toMinutes(hours.breakStart) : -1;
  const bE = hours.breakEnd ? toMinutes(hours.breakEnd) : -1;
  const busy = locks.filter((l) => l.staffId === staffId && l.startAt.startsWith(date))
    .map((l) => [toMinutes(l.startAt.slice(11, 16)), toMinutes(l.endAt.slice(11, 16))] as const);
  const out: string[] = [];
  const today = dateKey(new Date());
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  for (let s = open; s + durationMin <= close; s += intervalMin) {
    const e = s + durationMin;
    if (date === today && s <= nowMin + 30) continue; // 30 min lead time
    if (bS >= 0 && s < bE && e > bS) continue;
    if (busy.some(([bs, be]) => s < be && e > bs)) continue;
    out.push(fmt(s));
  }
  return out;
}
/** Every start time in opening hours with its availability, for display:
 *  booked/break/past slots stay visible but unavailable. */
export function daySlots(date: string, hours: DayHours | undefined, closures: Closure[], locks: SlotLock[], staffId: string, durationMin: number, intervalMin: number = DEFAULT_SLOT_INTERVAL_MIN): { t: string; free: boolean }[] {
  if (!hours || hours.closed) return [];
  if (closures.some((c) => c.date === date)) return [];
  const free = new Set(freeSlots(date, hours, closures, locks, staffId, durationMin, intervalMin));
  const open = toMinutes(hours.open), close = toMinutes(hours.close);
  const out: { t: string; free: boolean }[] = [];
  for (let s = open; s + durationMin <= close; s += intervalMin) out.push({ t: fmt(s), free: free.has(fmt(s)) });
  return out;
}
export function lockIds(shopId: string, staffId: string, date: string, startHHMM: string, durationMin: number): { id: string; startAt: string; endAt: string }[] {
  const start = toMinutes(startHHMM); const out = [];
  for (let s = start; s < start + durationMin; s += SLOT_MIN) {
    out.push({ id: `${shopId}_${staffId}_${date}T${fmt(s)}`, startAt: `${date}T${fmt(s)}:00`, endAt: `${date}T${fmt(s + SLOT_MIN)}:00` });
  }
  return out;
}
