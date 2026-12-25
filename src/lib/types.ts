export interface Shop {
  shopId: string;
  name: string;
  slug: string;
  timezone: "Europe/Madrid";
  minNoticeMinutes: number;
  cancelLimitHours: number;
}

export interface Service {
  shopId: string;
  name: string;
  priceCents: number;
  durationMin: number;
}

export interface Staff {
  shopId: string;
  name: string;
}

/** Local wall-clock times "HH:mm". Gaps between intervals are breaks. */
export interface Interval {
  start: string;
  end: string;
}

/** Keys "1" (Monday) to "7" (Sunday). An empty list means closed. */
export type WeekHours = Record<string, Interval[]>;

export interface OpeningHours {
  shopId: string;
  days: WeekHours;
}

/** Calendar dates "YYYY-MM-DD", both inclusive. */
export interface Closure {
  shopId: string;
  from: string;
  to: string;
  reason: string;
}

export type WithId<T> = T & { id: string };
