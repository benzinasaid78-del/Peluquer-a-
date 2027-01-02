"use client";
import { use, useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db, firebaseConfigured } from "@/lib/firebase";
import { createBooking } from "@/lib/booking";
import { freeSlots, dateKey } from "@/lib/availability";
import ConfigNotice from "@/components/ConfigNotice";
import type { Closure, OpeningHours, Service, Shop, SlotLock, Staff } from "@/lib/types";

async function load<T>(col: string, shopId: string): Promise<T[]> {
  const snap = await getDocs(query(collection(db(), col), where("shopId", "==", shopId)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}
export default function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [shop, setShop] = useState<Shop | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [hours, setHours] = useState<OpeningHours | null>(null);
  const [closures, setClosures] = useState<Closure[]>([]);
  const [locks, setLocks] = useState<SlotLock[]>([]);
  const [serviceId, setServiceId] = useState(""); const [staffId, setStaffId] = useState("any");
  const [date, setDate] = useState(dateKey(new Date())); const [time, setTime] = useState("");
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (!firebaseConfigured) return; (async () => {
    const snap = await getDocs(query(collection(db(), "shops"), where("slug", "==", slug)));
    if (snap.empty) { setMsg("Salón no encontrado."); return; }
    const s = { id: snap.docs[0].id, ...snap.docs[0].data() } as Shop; setShop(s);
    const [sv, st, oh, cl, lk] = await Promise.all([load<Service>("services", s.id), load<Staff>("staff", s.id), load<OpeningHours>("openingHours", s.id), load<Closure>("closures", s.id), load<SlotLock>("slotLocks", s.id)]);
    setServices(sv.filter((x) => x.active)); setStaff(st.filter((x) => x.active)); setHours(oh[0] ?? null); setClosures(cl); setLocks(lk);
    if (sv[0]) setServiceId(sv[0].id);
  })().catch(() => setMsg("Error cargando el salón.")); }, [slug]);
  const service = services.find((s) => s.id === serviceId);
  const slots = useMemo(() => {
    if (!service || !hours) return [];
    const day = hours.days.find((d) => d.day === new Date(date + "T12:00:00").getDay());
    const people = staffId === "any" ? staff : staff.filter((s) => s.id === staffId);
    const map = new Map<string, string>();
    for (const p of people) for (const t of freeSlots(date, day, closures, locks, p.id, service.durationMin)) if (!map.has(t)) map.set(t, p.id);
    return [...map.entries()].sort().map(([t, pid]) => ({ t, pid }));
  }, [service, hours, date, staffId, staff, closures, locks]);
  if (!firebaseConfigured) return <ConfigNotice />;
  async function submit() {
    if (!shop || !service || !time || !name.trim() || phone.trim().length < 6) { setMsg("Completa servicio, hora, nombre y teléfono."); return; }
    const chosen = slots.find((s) => s.t === time); if (!chosen) return;
    setBusy(true);
    try {
      await createBooking({ shopId: shop.id, staffId: chosen.pid, service, date, time, clientName: name, clientPhone: phone, source: "public" });
      setMsg(`✅ Reserva confirmada: ${service.name} el ${date} a las ${time}. Te esperamos, ${name}.`);
    } catch (e) { setMsg(e instanceof Error && e.message === "SLOT_TAKEN" ? "Esa hora acaba de ocuparse. Elige otra." : "No se pudo reservar. Inténtalo de nuevo."); }
    setBusy(false);
  }
  return (
    <main className="max-w-xl mx-auto p-6">
      <h1 className="text-3xl font-bold">{shop?.name ?? "Reservar"}</h1>
      {shop?.address && <p className="text-stone-500 mb-6">{shop.address}</p>}
      <label className="block mt-4 font-medium">Servicio</label>
      <select className="w-full border rounded-xl p-3 bg-white" value={serviceId} onChange={(e) => { setServiceId(e.target.value); setTime(""); }}>
        {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.durationMin} min · {s.priceEur} €</option>)}
      </select>
      <label className="block mt-4 font-medium">Profesional</label>
      <select className="w-full border rounded-xl p-3 bg-white" value={staffId} onChange={(e) => { setStaffId(e.target.value); setTime(""); }}>
        <option value="any">Cualquiera</option>
        {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <label className="block mt-4 font-medium">Día</label>
      <input type="date" className="w-full border rounded-xl p-3 bg-white" value={date} min={dateKey(new Date())} onChange={(e) => { setDate(e.target.value); setTime(""); }} />
      <label className="block mt-4 font-medium">Hora libre</label>
      <div className="flex flex-wrap gap-2">{slots.length === 0 && <p className="text-stone-500">Sin horas libres ese día.</p>}
        {slots.map(({ t }) => <button key={t} onClick={() => setTime(t)} className={`px-3 py-2 rounded-lg border ${time === t ? "bg-stone-900 text-white" : "bg-white"}`}>{t}</button>)}
      </div>
      <input className="w-full border rounded-xl p-3 mt-4 bg-white" placeholder="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="w-full border rounded-xl p-3 mt-3 bg-white" placeholder="Tu teléfono" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <p className="text-xs text-stone-500 mt-2">Solo guardamos tu nombre y teléfono para gestionar la reserva.</p>
      <button disabled={busy} onClick={submit} className="w-full bg-stone-900 text-white py-3 rounded-xl mt-4 disabled:opacity-50">{busy ? "Reservando…" : "Confirmar reserva"}</button>
      {msg && <p className="mt-4 p-3 bg-white border rounded-xl">{msg}</p>}
    </main>
  );
}
