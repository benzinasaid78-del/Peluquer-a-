import { collection, doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { lockIds, toMinutes, fmt } from "./availability";
import type { Service } from "./types";

export interface NewBooking { shopId: string; staffId: string; service: Service; date: string; time: string; clientName: string; clientPhone: string; source: "public" | "manual"; }
/** Atomic: creates the booking + one slot-lock per 15 min. If any lock exists, the whole transaction fails => no double booking. */
export async function createBooking(b: NewBooking): Promise<string> {
  const endMin = toMinutes(b.time) + b.service.durationMin;
  const locks = lockIds(b.shopId, b.staffId, b.date, b.time, b.service.durationMin);
  const bookingRef = doc(collection(db(), "bookings"));
  await runTransaction(db(), async (tx) => {
    for (const l of locks) {
      const snap = await tx.get(doc(db(), "slotLocks", l.id));
      if (snap.exists()) throw new Error("SLOT_TAKEN");
    }
    tx.set(bookingRef, {
      shopId: b.shopId, staffId: b.staffId, serviceId: b.service.id, serviceName: b.service.name,
      clientName: b.clientName.trim(), clientPhone: b.clientPhone.trim(),
      startAt: `${b.date}T${b.time}:00`, endAt: `${b.date}T${fmt(endMin)}:00`,
      status: "confirmed", source: b.source, createdAt: serverTimestamp(),
    });
    for (const l of locks) tx.set(doc(db(), "slotLocks", l.id), { shopId: b.shopId, staffId: b.staffId, startAt: l.startAt, endAt: l.endAt, bookingId: bookingRef.id });
    const clientRef = doc(db(), "clients", `${b.shopId}_${b.clientPhone.replace(/\D/g, "")}`);
    tx.set(clientRef, { shopId: b.shopId, name: b.clientName.trim(), phone: b.clientPhone.trim() }, { merge: true });
  });
  return bookingRef.id;
}
export async function cancelBooking(shopId: string, staffId: string, bookingId: string, date: string, time: string, durationMin: number): Promise<void> {
  const locks = lockIds(shopId, staffId, date, time, durationMin);
  await runTransaction(db(), async (tx) => {
    tx.update(doc(db(), "bookings", bookingId), { status: "cancelled" });
    for (const l of locks) tx.delete(doc(db(), "slotLocks", l.id));
  });
}
