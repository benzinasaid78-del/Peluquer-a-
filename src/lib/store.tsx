"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "./firebase";
import { createBooking, cancelBooking } from "./booking";
import { stubReminderProvider } from "./reminders";
import { defaultDays, demoBookings, demoClients, demoServices, demoShop, demoStaff } from "./demo";
import type { Booking, BookingStatus, Client, Closure, DayHours, Service, Shop, Staff } from "./types";
import { Toasts } from "@/components/ui";

export interface Store {
  demo: boolean; loading: boolean; user: User | null; ownerName: string;
  shop: Shop | null; services: Service[]; staff: Staff[]; bookings: Booking[]; clients: Client[];
  days: DayHours[]; closures: Closure[];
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
  addClosure: (date: string, reason?: string) => Promise<void>;
  deleteClosure: (id: string) => Promise<void>;
  addStamp: (name: string, phone: string) => Promise<string>;
  logout: () => Promise<void>;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error("store"); return s; };

async function load<T>(col: string, shopId: string): Promise<T[]> {
  const snap = await getDocs(query(collection(db(), col), where("shopId", "==", shopId)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}
const uid = () => Math.random().toString(36).slice(2, 10);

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
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const toastId = useRef(0);
  const toast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);

  const refresh = useCallback(async (shopId: string) => {
    const [sv, st, bk, oh, cl, cli] = await Promise.all([
      load<Service>("services", shopId), load<Staff>("staff", shopId), load<Booking>("bookings", shopId),
      load<{ days: DayHours[] }>("openingHours", shopId), load<Closure>("closures", shopId), load<Client>("clients", shopId),
    ]);
    setServices(sv); setStaff(st); setClosures(cl); setClients(cli);
    setBookings(bk.sort((a, b) => a.startAt.localeCompare(b.startAt)));
    if (oh[0]) setDays(oh[0].days);
  }, []);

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
    shop, services, staff, bookings, clients, days, closures, toast,
    async createShop(name, slug) {
      if (demo || !user) return;
      const clean = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
      const ref = doc(collection(db(), "shops"));
      const data = { shopId: ref.id, ownerUid: user.uid, name: name.trim(), slug: clean, timezone: "Europe/Madrid", loyaltyStampsForReward: 10, loyaltyReward: "Corte gratis" };
      await setDoc(ref, data);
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
        setBookings((prev) => [...prev, { id: uid(), shopId: shop.id, staffId: person.id, serviceId: service.id, serviceName: service.name, clientName: b.name, clientPhone: b.phone, startAt: `${b.date}T${b.time}:00`, endAt: `${b.date}T${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}:00`, status: "confirmed" as const, source: "manual" as const, priceEur: service.priceEur }].sort((x, y) => x.startAt.localeCompare(y.startAt)));
        if (!clients.some((c) => c.phone === b.phone)) setClients((c) => [...c, { id: uid(), shopId: shop.id, name: b.name, phone: b.phone }]);
        toast("Reserva creada"); return true;
      }
      try {
        const id = await createBooking({ shopId: shop.id, staffId: person.id, service, date: b.date, time: b.time, clientName: b.name, clientPhone: b.phone, source: "manual" });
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
      } else await updateDoc(doc(db(), "bookings", b.id), { status: s });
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
    async addStamp(name, phone) {
      if (!shop) return "";
      if (demo) return `${name || phone}: sello añadido (demo)`;
      const clean = phone.replace(/\D/g, "");
      const ref = doc(db(), "loyaltyCards", `${shop.id}_${clean}`);
      const snap = await getDoc(ref);
      const stamps = (snap.exists() ? (snap.data().stamps as number) : 0) + 1;
      await setDoc(ref, { shopId: shop.id, phone, name, stamps }, { merge: true });
      await addDoc(collection(db(), "loyaltyStamps"), { shopId: shop.id, phone });
      return stamps >= shop.loyaltyStampsForReward
        ? `${name || phone}: ${stamps} sellos. Recompensa: ${shop.loyaltyReward}`
        : `${name || phone}: ${stamps}/${shop.loyaltyStampsForReward} sellos`;
    },
    async logout() { if (!demo) await signOut(auth()); },
  }), [demo, loading, user, shop, services, staff, bookings, clients, days, closures, toast, refresh]);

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
