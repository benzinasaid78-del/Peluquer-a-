import { collection, doc, runTransaction, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { lockIds, toMinutes, fmt } from "./availability";
import type { Service, Shop } from "./types";
import { newToken, phoneHash } from "./loyalty";
import { displayData } from "./display";

export interface NewBooking { shop?: Shop; shopId: string; staffId: string; staffName?: string; service: Service; date: string; time: string; clientName: string; clientPhone: string; source: "public" | "manual"; }
/** Atomic: creates the booking + one slot-lock per 15 min. If any lock exists, the whole transaction fails => no double booking. */
export async function createBooking(b: NewBooking): Promise<{ id: string; cardToken: string }> {
  const endMin = toMinutes(b.time) + b.service.durationMin;
  const locks = lockIds(b.shopId, b.staffId, b.date, b.time, b.service.durationMin);
  const bookingRef = doc(collection(db(), "bookings"));
  const hash = await phoneHash(b.clientPhone);
  const clientRefId = `${b.shopId}_${hash}`;
  const cardToken = newToken();
  await runTransaction(db(), async (tx) => {
    for (const l of locks) {
      const snap = await tx.get(doc(db(), "slotLocks", l.id));
      if (snap.exists()) throw new Error("SLOT_TAKEN");
    }
    const loyaltyRef = doc(db(), "loyaltyCards", clientRefId);
    const loyaltySnap = await tx.get(loyaltyRef);
    const stamps = loyaltySnap.exists() ? ((loyaltySnap.data().stamps as number) ?? 0) : 0;
    tx.set(bookingRef, {
      shopId: b.shopId, staffId: b.staffId, serviceId: b.service.id, serviceName: b.service.name,
      clientName: b.clientName.trim(), clientPhone: b.clientPhone.trim(),
      startAt: `${b.date}T${b.time}:00`, endAt: `${b.date}T${fmt(endMin)}:00`,
      status: "confirmed", source: b.source, createdAt: serverTimestamp(),
    });
    for (const l of locks) tx.set(doc(db(), "slotLocks", l.id), { shopId: b.shopId, staffId: b.staffId, startAt: l.startAt, endAt: l.endAt, bookingId: bookingRef.id });
    const clientRef = doc(db(), "clients", `${b.shopId}_${b.clientPhone.replace(/\D/g, "")}`);
    tx.set(clientRef, { shopId: b.shopId, name: b.clientName.trim(), phone: b.clientPhone.trim() }, { merge: true });
    tx.set(loyaltyRef, { shopId: b.shopId, phoneHash: hash, name: b.clientName.trim() }, { merge: true });
    if (b.shop) tx.set(doc(db(), "publicCards", cardToken), {
      shopId: b.shopId, shopSlug: b.shop.slug, shopName: b.shop.name, clientName: b.clientName.trim(),
      clientRef: clientRefId, phoneHash: hash, stamps,
      stampsForReward: b.shop.loyaltyStampsForReward || 10, reward: b.shop.loyaltyReward || "Recompensa",
    });
  });
  // Privacy-safe copy for the in-salon TV display. Best effort after the
  // booking commits: until the displayBookings rules are published this
  // simply does nothing, and the owner's panel backfills it later.
  await setDoc(doc(db(), "displayBookings", bookingRef.id), displayData({
    shopId: b.shopId, startAt: `${b.date}T${b.time}:00`, endAt: `${b.date}T${fmt(endMin)}:00`,
    clientName: b.clientName, serviceName: b.service.name, status: "confirmed",
  }, b.staffName ?? "")).catch(() => {});
  return { id: bookingRef.id, cardToken };
}
export async function cancelBooking(shopId: string, staffId: string, bookingId: string, date: string, time: string, durationMin: number): Promise<void> {
  const locks = lockIds(shopId, staffId, date, time, durationMin);
  await runTransaction(db(), async (tx) => {
    tx.update(doc(db(), "bookings", bookingId), { status: "cancelled" });
    for (const l of locks) tx.delete(doc(db(), "slotLocks", l.id));
  });
  // Remove it from the salon TV display too (best effort, see createBooking).
  await setDoc(doc(db(), "displayBookings", bookingId), { status: "cancelled" }, { merge: true }).catch(() => {});
}
