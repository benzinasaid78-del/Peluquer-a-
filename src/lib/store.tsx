"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, runTransaction, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "./firebase";
import { createBooking, cancelBooking } from "./booking";
import { stubReminderProvider } from "./reminders";
import { defaultDays, demoBookings, demoClients, demoServices, demoShop, demoStaff } from "./demo";
import type { Booking, BookingStatus, Client, Closure, DayHours, LoyaltyCard, Service, Shop, Staff } from "./types";
import { cleanPhone, newToken, phoneHash } from "./loyalty";
import { cleanSlug, slugError } from "./slug";
import { displayData } from "./display";
import { Toasts } from "@/components/ui";

export interface Store {
  demo: boolean; loading: boolean; user: User | null; ownerName: string;
  shop: Shop | null; services: Service[]; staff: Staff[]; bookings: Booking[]; clients: Client[];
  days: DayHours[]; closures: Closure[]; loyalty: LoyaltyCard[];
  toast: (t: string) => void;
  createShop: (name: string, slug: string) => Promise<void>;
  addBooking: (b: { name: string; phone: string; date: string; time: string; serviceId: string; staffId: string }) => Promise<boolean>;
  setBookingStatus: (b: Booking, s: BookingStatus) => Promise<void>;
  saveService: (s: Partial<Service> & { name: string }) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  saveStaff: (s: Partial<Staff> & { name: string }) => Promise<void>;
  deleteStaff: (id: string) => Promise<void>;
  saveDays: (d: DayHours[]) => Promise<void>;
  saveShop: (patch: Partial<Shop>) => Promise<void>;
  changeSlug: (slug: string) => Promise<{ ok: boolean; error?: string }>;
  addClosure: (date: string, reason?: string) => Promise<void>;
  deleteClosure: (id: string) => Promise<void>;
  addStamp: (name: string, phone: string, force?: boolean) => Promise<{ message: string; stamps: number; token: string; duplicate?: boolean; rewardReached?: boolean }>;
  redeemReward: (name: string, phone: string) => Promise<string>;
  cardTokenFor: (name: string, phone: string) => Promise<string>;
  sendAbsenceReminder: (c: Client) => Promise<void>;
  logout: () => Promise<void>;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error("store"); return s; };

async function load<T>(col: string, shopId: string): Promise<T[]> {
  const snap = await getDocs(query(collection(db(), col), where("shopId", "==", shopId)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}
const uid = () => Math.random().toString(36).slice(2, 10);


async function ensurePublicCard(shop: Shop, name: string, phone: string, hash: string, refId: string, stamps: number): Promise<string> {
  const existing = await getDocs(query(collection(db(), "publicCards"), where("shopId", "==", shop.id), where("phoneHash", "==", hash)));
  const data = { shopId: shop.id, shopSlug: shop.slug, shopName: shop.name, clientName: name, clientRef: refId, phoneHash: hash, stamps, stampsForReward: shop.loyaltyStampsForReward || 10, reward: shop.loyaltyReward || "Recompensa" };
  if (!existing.empty) {
    await Promise.all(existing.docs.map((d) => updateDoc(d.ref, data)));
    return existing.docs[0].id;
  }
  const token = newToken();
  await setDoc(doc(db(), "publicCards", token), data);
  return token;
}


// Backfill the privacy-safe TV display copies for today onwards, so bookings
// made before the display existed (or before its rules were published) show
// up as soon as the owner opens the panel. Throttled; failures are silent.
let lastDisplaySync = 0;
async function syncDisplay(shopId: string, bookings: Booking[], staff: Staff[]) {
  if (Date.now() - lastDisplaySync < 60_000) return;
  lastDisplaySync = Date.now();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
  const names = new Map(staff.map((x) => [x.id, x.name]));
  await Promise.all(bookings
    .filter((b) => b.startAt.slice(0, 10) >= today)
    .map((b) => setDoc(doc(db(), "displayBookings", b.id), displayData(b, names.get(b.staffId) ?? ""), { merge: true }).catch(() => {})));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const demo = !firebaseConfigured;
  const [loading, setLoading] = useState(!demo);
  const [user, setUser] = useState<User | null>(null);
  const [shop, setShop] = useState<Shop | null>(demo ? demoShop : null);
  const [services, setServices] = useState<Service[]>(demo ? demoServices : []);
  const [staff, setStaff] = useState<Staff[]>(demo ? demoStaff : []);
  const [bookings, setBookings] = useState<Booking[]>(demo ? demoBookings() : []);
  const [clients, setClients] = useState<Client[]>(demo ? demoClients : []);
  const [days, setDays] = useState<DayHours[]>(defaultDays);
  const [closures, setClosures] = useState<Closure[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltyCard[]>([]);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const toastId = useRef(0);
  const toast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);

  const refresh = useCallback(async (shopId: string) => {
    const [sv, st, bk, oh, cl, cli, loy] = await Promise.all([
      load<Service>("services", shopId), load<Staff>("staff", shopId), load<Booking>("bookings", shopId),
      load<{ days: DayHours[] }>("openingHours", shopId), load<Closure>("closures", shopId), load<Client>("clients", shopId),
      load<LoyaltyCard>("loyaltyCards", shopId),
    ]);
    setServices(sv); setStaff(st); setClosures(cl); setClients(cli);
    const hashes = await Promise.all(cli.map(async (c) => [await phoneHash(c.phone), c.phone] as const));
    const byHash = new Map(hashes);
    setLoyalty(loy.map((l) => ({ ...l, phone: l.phone ?? (l.phoneHash ? byHash.get(l.phoneHash) : undefined) })));
    setBookings(bk.sort((a, b) => a.startAt.localeCompare(b.startAt)));
    if (oh[0]) setDays(oh[0].days);
    void syncDisplay(shopId, bk, st);
  }, []);

  // Live bookings: new public reservations appear in the open panel at once
  // (this is what powers the new-booking sound alert in the shell).
  const shopId = shop?.id;
  useEffect(() => {
    if (demo || !shopId) return;
    return onSnapshot(
      query(collection(db(), "bookings"), where("shopId", "==", shopId)),
      (snap) => setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking).sort((a, b) => a.startAt.localeCompare(b.startAt))),
      () => {},
    );
  }, [demo, shopId]);

  useEffect(() => {
    if (demo) return;
    return onAuthStateChanged(auth(), async (u) => {
      setUser(u);
      if (!u) { setLoading(false); return; }
      const snap = await getDocs(query(collection(db(), "shops"), where("ownerUid", "==", u.uid)));
      if (!snap.empty) { const s = { id: snap.docs[0].id, ...snap.docs[0].data() } as Shop; setShop(s); await refresh(s.id); }
      setLoading(false);
    });
  }, [demo, refresh]);

  const store: Store = useMemo(() => ({
    demo, loading, user, ownerName: demo ? "Carlos" : (user?.email?.split("@")[0] ?? "Dueño"),
    shop, services, staff, bookings, clients, days, closures, loyalty, toast,
    async createShop(name, slug) {
      if (demo || !user) return;
      const clean = cleanSlug(slug);
      const err = slugError(clean);
      if (err) { toast(err); return; }
      const taken = await getDocs(query(collection(db(), "shops"), where("slug", "==", clean)));
      if (!taken.empty) { toast("Ese enlace ya está en uso por otro salón. Elige otro."); return; }
      const ref = doc(collection(db(), "shops"));
      const data = { shopId: ref.id, ownerUid: user.uid, name: name.trim(), slug: clean, timezone: "Europe/Madrid", loyaltyStampsForReward: 10, loyaltyReward: "Corte gratis", loyaltyAbsenceWeeks: 4, slotIntervalMinutes: 60 };
      await setDoc(ref, data);
      // Claim the slug in the uniqueness index (best effort until rules allow it).
      await setDoc(doc(db(), "slugIndex", clean), { shopId: ref.id, ownerUid: user.uid }).catch(() => {});
      await setDoc(doc(db(), "openingHours", ref.id), { shopId: ref.id, days: defaultDays });
      setShop({ id: ref.id, ...data }); await refresh(ref.id);
    },
    async addBooking(b) {
      const service = services.find((s) => s.id === b.serviceId) ?? services[0];
      const person = staff.find((s) => s.id === b.staffId) ?? staff[0];
      if (!shop || !service || !person) { toast("Añade antes un servicio y un profesional"); return false; }
      if (demo) {
        const clash = bookings.some((x) => x.staffId === person.id && x.status !== "cancelled" && x.startAt.slice(0, 10) === b.date &&
          x.startAt.slice(11, 16) < `${String(Math.floor((Number(b.time.slice(0, 2)) * 60 + Number(b.time.slice(3)) + service.durationMin) / 60)).padStart(2, "0")}:${String((Number(b.time.slice(0, 2)) * 60 + Number(b.time.slice(3)) + service.durationMin) % 60).padStart(2, "0")}` &&
          x.endAt.slice(11, 16) > b.time);
        if (clash) { toast("Esa hora está ocupada"); return false; }
        const endMin = Number(b.time.slice(0, 2)) * 60 + Number(b.time.slice(3)) + service.durationMin;
        setBookings((prev) => [...prev, { id: uid(), shopId: shop.id, staffId: person.id, serviceId: service.id, serviceName: service.name, clientName: b.name, clientPhone: b.phone, startAt: `${b.date}T${b.time}:00`, endAt: `${b.date}T${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}:00`, status: "confirmed" as const, source: "manual" as const, priceEur: service.priceEur, createdAt: new Date().toISOString() }].sort((x, y) => x.startAt.localeCompare(y.startAt)));
        if (!clients.some((c) => c.phone === b.phone)) setClients((c) => [...c, { id: uid(), shopId: shop.id, name: b.name, phone: b.phone }]);
        toast("Reserva creada"); return true;
      }
      try {
        const { id } = await createBooking({ shop, shopId: shop.id, staffId: person.id, staffName: person.name, service, date: b.date, time: b.time, clientName: b.name, clientPhone: b.phone, source: "manual" });
        await stubReminderProvider.schedule(shop.id, id, b.phone, `${b.date}T${b.time}:00`).catch(() => {});
        toast("Reserva creada"); await refresh(shop.id); return true;
      } catch { toast("Esa hora está ocupada"); return false; }
    },
    async setBookingStatus(b, s) {
      if (!shop) return;
      if (demo) { setBookings((prev) => prev.map((x) => x.id === b.id ? { ...x, status: s } : x)); toast("Reserva actualizada"); return; }
      if (s === "cancelled") {
        const service = services.find((x) => x.id === b.serviceId);
        await cancelBooking(shop.id, b.staffId, b.id, b.startAt.slice(0, 10), b.startAt.slice(11, 16), service?.durationMin ?? 30);
      } else {
        await updateDoc(doc(db(), "bookings", b.id), { status: s });
        // Keep the salon TV display in step (best effort until rules are published).
        await setDoc(doc(db(), "displayBookings", b.id),
          displayData({ ...b, status: s }, staff.find((x) => x.id === b.staffId)?.name ?? ""), { merge: true }).catch(() => {});
      }
      toast("Reserva actualizada"); await refresh(shop.id);
    },
    async saveService(s) {
      if (!shop) return;
      const data = { name: s.name, durationMin: s.durationMin ?? 30, priceEur: s.priceEur ?? 0, category: s.category ?? "General", active: s.active ?? true };
      if (demo) { setServices((prev) => s.id ? prev.map((x) => x.id === s.id ? { ...x, ...data } : x) : [...prev, { id: uid(), shopId: shop.id, ...data }]); }
      else if (s.id) { await updateDoc(doc(db(), "services", s.id), data); await refresh(shop.id); }
      else { await addDoc(collection(db(), "services"), { shopId: shop.id, ...data }); await refresh(shop.id); }
      toast("Servicio guardado");
    },
    async deleteService(id) {
      if (!shop) return;
      if (demo) setServices((p) => p.filter((x) => x.id !== id));
      else { await deleteDoc(doc(db(), "services", id)); await refresh(shop.id); }
      toast("Servicio eliminado");
    },
    async saveStaff(s) {
      if (!shop) return;
      const data = { name: s.name, role: s.role ?? "Profesional", active: s.active ?? true, serviceIds: s.serviceIds ?? [] };
      if (demo) setStaff((prev) => s.id ? prev.map((x) => x.id === s.id ? { ...x, ...data } : x) : [...prev, { id: uid(), shopId: shop.id, ...data }]);
      else if (s.id) { await updateDoc(doc(db(), "staff", s.id), data); await refresh(shop.id); }
      else { await addDoc(collection(db(), "staff"), { shopId: shop.id, ...data }); await refresh(shop.id); }
      toast("Empleado guardado");
    },
    async deleteStaff(id) {
      if (!shop) return;
      if (demo) setStaff((p) => p.filter((x) => x.id !== id));
      else { await deleteDoc(doc(db(), "staff", id)); await refresh(shop.id); }
      toast("Empleado eliminado");
    },
    async saveDays(d) {
      setDays(d);
      if (!demo && shop) await setDoc(doc(db(), "openingHours", shop.id), { shopId: shop.id, days: d });
      toast("Horario guardado");
    },
    async saveShop(patch) {
      if (!shop) return;
      setShop({ ...shop, ...patch });
      if (!demo) await updateDoc(doc(db(), "shops", shop.id), patch as Record<string, unknown>);
      toast("Cambios guardados");
    },
    async changeSlug(raw) {
      if (!shop) return { ok: false, error: "No hay salón cargado." };
      const clean = cleanSlug(raw);
      if (clean === shop.slug) return { ok: true };
      const err = slugError(clean);
      if (err) return { ok: false, error: err };
      if (demo) { setShop({ ...shop, slug: clean }); return { ok: true }; }
      const takenMsg = "Ese enlace ya está en uso por otro salón. Elige otro.";
      // Uniqueness across shops (covers shops created before the slug index).
      const clash = await getDocs(query(collection(db(), "shops"), where("slug", "==", clean)));
      if (clash.docs.some((d) => d.id !== shop.id)) return { ok: false, error: takenMsg };
      try {
        // Atomic claim: slugIndex/{slug} can belong to only one shop.
        await runTransaction(db(), async (tx) => {
          const idxRef = doc(db(), "slugIndex", clean);
          const idx = await tx.get(idxRef);
          if (idx.exists() && idx.data().shopId !== shop.id) throw new Error("slug-taken");
          const oldRef = doc(db(), "slugIndex", shop.slug);
          const old = await tx.get(oldRef);
          tx.set(idxRef, { shopId: shop.id, ownerUid: shop.ownerUid });
          if (old.exists() && old.data().shopId === shop.id) tx.delete(oldRef);
          tx.update(doc(db(), "shops", shop.id), { slug: clean, previousSlugs: [...new Set([...(shop.previousSlugs ?? []), shop.slug])] });
        });
      } catch (e) {
        if (e instanceof Error && e.message === "slug-taken") return { ok: false, error: takenMsg };
        // Rules without slugIndex yet: fall back to the checked update above.
        // Publishing the updated firestore.rules makes the claim atomic.
        await updateDoc(doc(db(), "shops", shop.id), { slug: clean, previousSlugs: [...new Set([...(shop.previousSlugs ?? []), shop.slug])] });
      }
      setShop({ ...shop, slug: clean });
      return { ok: true };
    },
    async addClosure(date, reason) {
      if (!shop || !date) return;
      if (demo) setClosures((c) => [...c, { id: uid(), shopId: shop.id, date, reason }]);
      else { await addDoc(collection(db(), "closures"), { shopId: shop.id, date, reason: reason ?? "" }); await refresh(shop.id); }
      toast("Día cerrado");
    },
    async deleteClosure(id) {
      if (!shop) return;
      if (demo) setClosures((c) => c.filter((x) => x.id !== id));
      else { await deleteDoc(doc(db(), "closures", id)); await refresh(shop.id); }
    },
    async addStamp(name, phone, force) {
      if (!shop) return { message: "", stamps: 0, token: "" };
      const goal = shop.loyaltyStampsForReward || 10;
      if (demo) {
        const cur = loyalty.find((l) => cleanPhone(l.phone ?? "") === cleanPhone(phone));
        const stamps = (cur?.stamps ?? 0) + 1;
        setLoyalty((prev) => cur ? prev.map((l) => l.id === cur.id ? { ...l, stamps } : l) : [...prev, { id: uid(), shopId: shop.id, phone, name, stamps }]);
        return { message: stamps >= goal ? `¡Recompensa conseguida! ${shop.loyaltyReward}` : `${name || phone}: ${stamps}/${goal} sellos`, stamps, token: "demo", rewardReached: stamps >= goal };
      }
      const hash = await phoneHash(phone);
      const refId = `${shop.id}_${hash}`;
      const ref = doc(db(), "loyaltyCards", refId);
      let stamps = 0; let duplicate = false;
      await runTransaction(db(), async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.exists() ? snap.data() : {};
        // migrate legacy card keyed by raw phone
        let legacyStamps = 0;
        if (!snap.exists()) {
          const legacy = await tx.get(doc(db(), "loyaltyCards", `${shop.id}_${cleanPhone(phone)}`));
          if (legacy.exists()) legacyStamps = (legacy.data().stamps as number) ?? 0;
        }
        const last = data.lastStampAt as string | undefined;
        if (!force && last && Date.now() - new Date(last).getTime() < 90_000) { duplicate = true; stamps = (data.stamps as number) ?? legacyStamps; return; }
        stamps = ((data.stamps as number) ?? legacyStamps) + 1;
        tx.set(ref, { shopId: shop.id, phoneHash: hash, name: name || (data.name as string) || "", stamps, lastStampAt: new Date().toISOString() }, { merge: true });
      });
      if (duplicate) return { message: "Ya se añadió un sello hace un momento. ¿Añadir otro?", stamps, token: "", duplicate: true };
      await addDoc(collection(db(), "loyaltyStamps"), { shopId: shop.id, phoneHash: hash, type: "stamp", createdAt: serverTimestamp() });
      const token = await ensurePublicCard(shop, name, phone, hash, refId, stamps);
      await refresh(shop.id);
      return { message: stamps >= goal ? `¡Recompensa conseguida! ${shop.loyaltyReward}` : `${name || phone}: ${stamps}/${goal} sellos`, stamps, token, rewardReached: stamps >= goal };
    },
    async redeemReward(name, phone) {
      if (!shop) return "";
      const goal = shop.loyaltyStampsForReward || 10;
      if (demo) {
        const cur = loyalty.find((l) => cleanPhone(l.phone ?? "") === cleanPhone(phone));
        if (!cur || cur.stamps < goal) return "Aún no tiene sellos suficientes";
        setLoyalty((prev) => prev.map((l) => l.id === cur.id ? { ...l, stamps: l.stamps - goal } : l));
        return `Recompensa canjeada: ${shop.loyaltyReward}`;
      }
      const hash = await phoneHash(phone);
      const refId = `${shop.id}_${hash}`;
      const ref = doc(db(), "loyaltyCards", refId);
      let stamps = -1;
      await runTransaction(db(), async (tx) => {
        const snap = await tx.get(ref);
        const cur = snap.exists() ? ((snap.data().stamps as number) ?? 0) : 0;
        if (cur < goal) return;
        stamps = cur - goal;
        tx.set(ref, { stamps, redemptions: ((snap.data()?.redemptions as number) ?? 0) + 1 }, { merge: true });
      });
      if (stamps < 0) return "Aún no tiene sellos suficientes";
      await addDoc(collection(db(), "loyaltyStamps"), { shopId: shop.id, phoneHash: hash, type: "redeem", reward: shop.loyaltyReward, createdAt: serverTimestamp() });
      await ensurePublicCard(shop, name, phone, hash, refId, stamps);
      await refresh(shop.id);
      return `Recompensa canjeada: ${shop.loyaltyReward}. Quedan ${stamps} sellos`;
    },
    async cardTokenFor(name, phone) {
      if (!shop || demo) return "demo";
      const hash = await phoneHash(phone);
      const refId = `${shop.id}_${hash}`;
      const snap = await getDoc(doc(db(), "loyaltyCards", refId));
      const stamps = snap.exists() ? ((snap.data().stamps as number) ?? 0) : 0;
      if (!snap.exists()) await setDoc(doc(db(), "loyaltyCards", refId), { shopId: shop.id, phoneHash: hash, name, stamps: 0 }, { merge: true });
      const token = await ensurePublicCard(shop, name, phone, hash, refId, stamps);
      await refresh(shop.id);
      return token;
    },
    async sendAbsenceReminder(c) {
      if (!shop) return;
      if (demo) { toast(`Recordatorio registrado para ${c.name} (demo)`); return; }
      const link = `${window.location.origin}/book/${shop.slug}`;
      await addDoc(collection(db(), "reminders"), {
        shopId: shop.id, phone: c.phone, sendAt: new Date().toISOString(), status: "pending", channel: "stub", type: "absence",
        message: `Hola ${c.name}, ¡te echamos de menos en ${shop.name}! Reserva tu próxima cita aquí: ${link}`,
      });
      await updateDoc(doc(db(), "clients", c.id), { lastAbsenceReminderAt: new Date().toISOString() }).catch(() => {});
      toast(`Recordatorio «Te echamos de menos» registrado para ${c.name}`);
      await refresh(shop.id);
    },
    async logout() { if (!demo) await signOut(auth()); },
  }), [demo, loading, user, shop, services, staff, bookings, clients, days, closures, loyalty, toast, refresh]);

  return <Ctx.Provider value={store}>{children}<Toasts items={toasts} /></Ctx.Provider>;
}

export const eur = (v: number) => `${v.toLocaleString("es-ES", { maximumFractionDigits: 0 })} €`;
export const fmtDate = (key: string) => new Date(key + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
export const statusMeta: Record<BookingStatus, { label: string; tone: "amber" | "teal" | "zinc" | "red" }> = {
  pending: { label: "Pendiente", tone: "amber" },
  confirmed: { label: "Confirmada", tone: "teal" },
  done: { label: "Completada", tone: "zinc" },
  cancelled: { label: "Cancelada", tone: "red" },
  no_show: { label: "No vino", tone: "red" },
};
