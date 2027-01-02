import type { Booking, DisplayBooking } from "./types";

/** Privacy: the salon TV only ever shows the first name (+ surname initial). */
export function displayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Cliente";
  const first = parts[0].slice(0, 24);
  return parts.length > 1 ? `${first} ${parts[1][0].toUpperCase()}.` : first;
}

/** Minimal public copy of a booking for the in-salon display. Never any phone. */
export function displayData(b: Pick<Booking, "shopId" | "startAt" | "endAt" | "clientName" | "serviceName" | "status">, staffName: string): Omit<DisplayBooking, "id"> {
  return {
    shopId: b.shopId,
    date: b.startAt.slice(0, 10),
    startAt: b.startAt,
    endAt: b.endAt,
    firstName: displayName(b.clientName),
    serviceName: b.serviceName,
    staffName,
    status: b.status,
  };
}
