import { addDoc, collection } from "firebase/firestore";
import { db } from "./firebase";
/** Swappable reminder provider. Stub: records a pending reminder; swap send() for WhatsApp/SMS later. */
export interface ReminderProvider { schedule(shopId: string, bookingId: string, phone: string, startAt: string): Promise<void>; }
export const stubReminderProvider: ReminderProvider = {
  async schedule(shopId, bookingId, phone, startAt) {
    const sendAt = new Date(new Date(startAt).getTime() - 24 * 3600 * 1000).toISOString();
    await addDoc(collection(db(), "reminders"), { shopId, bookingId, phone, sendAt, status: "pending", channel: "stub" });
  },
};
