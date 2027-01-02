"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "@/lib/firebase";
import { createBooking, cancelBooking } from "@/lib/booking";
import { stubReminderProvider } from "@/lib/reminders";
import { dateKey } from "@/lib/availability";
import ConfigNotice from "@/components/ConfigNotice";
import type { Booking, Client, Closure, DayHours, Service, Shop, Staff } from "@/lib/types";

const defaultDays: DayHours[] = [0,1,2,3,4,5,6].map((day) => ({ day, open: "10:00", close: "20:00", breakStart: "14:00", breakEnd: "16:00", closed: day === 0 }));
const dayNames = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
async function load<T>(col: string, shopId: string): Promise<T[]> {
  const snap = await getDocs(query(collection(db(), col), where("shopId", "==", shopId)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}
export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null); const [shop, setShop] = useState<Shop | null>(null);
  const [services, setServices] = useState<Service[]>([]); const [staff, setStaff] = useState<Staff[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]); const [days, setDays] = useState<DayHours[]>(defaultDays);
  const [date, setDate] = useState(dateKey(new Date())); const [msg, setMsg] = useState("");
  const [shopName, setShopName] = useState(""); const [slug, setSlug] = useState("");
  const [svc, setSvc] = useState({ name: "", durationMin: 30, priceEur: 15 }); const [staffName, setStaffName] = useState("");
  const [manual, setManual] = useState({ name: "", phone: "", time: "10:00", serviceId: "", staffId: "" });
  const [closures, setClosures] = useState<Closure[]>([]); const [clients, setClients] = useState<Client[]>([]); const [closureDate, setClosureDate] = useState("");
  const [loyalPhone, setLoyalPhone] = useState(""); const [loyalName, setLoyalName] = useState("");
  useEffect(() => { if (!firebaseConfigured) return; return onAuthStateChanged(auth(), async (u) => {
    setUser(u); if (!u) return;
    const snap = await getDocs(query(collection(db(), "shops"), where("ownerUid", "==", u.uid)));
    if (!snap.empty) { const s = { id: snap.docs[0].id, ...snap.docs[0].data() } as Shop; setShop(s); refresh(s.id); }
  }); }, []);
  async function refresh(shopId: string) {
    const [sv, st, bk, oh, cl, cli] = await Promise.all([load<Service>("services", shopId), load<Staff>("staff", shopId), load<Booking>("bookings", shopId), load<{ days: DayHours[] }>("openingHours", shopId), load<Closure>("closures", shopId), load<Client>("clients", shopId)]); setClosures(cl); setClients(cli);
    setServices(sv); setStaff(st); setBookings(bk.sort((a, b) => a.startAt.localeCompare(b.startAt)));
    if (oh[0]) setDays(oh[0].days);
  }
  if (!firebaseConfigured) return <ConfigNotice />;
  if (!user) return <main className="p-8 max-w-sm mx-auto"><p className="mb-4">Inicia sesión para ver tu agenda.</p><Link className="bg-stone-900 text-white px-4 py-2 rounded-xl" href="/login">Entrar</Link></main>;
  async function createShop() {
    const clean = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (!shopName.trim() || !clean) { setMsg("Pon nombre y enlace del salón."); return; }
    const ref = doc(collection(db(), "shops"));
    const data = { shopId: ref.id, ownerUid: user!.uid, name: shopName.trim(), slug: clean, timezone: "Europe/Madrid", loyaltyStampsForReward: 10, loyaltyReward: "Corte gratis" };
    await setDoc(ref, data);
    await setDoc(doc(db(), "openingHours", ref.id), { shopId: ref.id, days: defaultDays });
    const s = { id: ref.id, ...data } as Shop; setShop(s); refresh(ref.id);
  }
  if (!shop) return (
    <main className="max-w-md mx-auto p-8"><h1 className="text-2xl font-bold mb-4">Crea tu salón</h1>
      <input className="w-full border rounded-xl p-3 mb-3 bg-white" placeholder="Nombre del salón" value={shopName} onChange={(e) => setShopName(e.target.value)} />
      <input className="w-full border rounded-xl p-3 mb-4 bg-white" placeholder="enlace (ej. barberia-centro)" value={slug} onChange={(e) => setSlug(e.target.value)} />
      <button onClick={createShop} className="w-full bg-stone-900 text-white py-3 rounded-xl">Crear salón</button>
      {msg && <p className="mt-3">{msg}</p>}</main>);
  const today = bookings.filter((b) => b.startAt.startsWith(date) && b.status === "confirmed");
  async function addService() { await addDoc(collection(db(), "services"), { shopId: shop!.id, ...svc, active: true }); refresh(shop!.id); }
  async function addStaff() { if (staffName.trim()) { await addDoc(collection(db(), "staff"), { shopId: shop!.id, name: staffName.trim(), active: true }); setStaffName(""); refresh(shop!.id); } }
  async function saveHours() { await setDoc(doc(db(), "openingHours", shop!.id), { shopId: shop!.id, days }); setMsg("Horario guardado."); }
  async function manualBooking() {
    const service = services.find((s) => s.id === manual.serviceId) ?? services[0];
    const person = staff.find((s) => s.id === manual.staffId) ?? staff[0];
    if (!service || !person) { setMsg("Añade antes un servicio y un profesional."); return; }
    try { const id = await createBooking({ shopId: shop!.id, staffId: person.id, service, date, time: manual.time, clientName: manual.name, clientPhone: manual.phone, source: "manual" });
      await stubReminderProvider.schedule(shop!.id, id, manual.phone, `${date}T${manual.time}:00`).catch(() => {});
      setMsg("Reserva creada."); refresh(shop!.id);
    } catch { setMsg("Esa hora está ocupada."); }
  }
  async function cancel(b: Booking) {
    const service = services.find((s) => s.id === b.serviceId);
    await cancelBooking(shop!.id, b.staffId, b.id, b.startAt.slice(0, 10), b.startAt.slice(11, 16), service?.durationMin ?? 30);
    refresh(shop!.id);
  }
  async function stamp() {
    const phone = loyalPhone.replace(/\D/g, ""); if (!phone) return;
    const ref = doc(db(), "loyaltyCards", `${shop!.id}_${phone}`);
    const snap = await getDoc(ref); const stamps = (snap.exists() ? (snap.data().stamps as number) : 0) + 1;
    await setDoc(ref, { shopId: shop!.id, phone: loyalPhone, name: loyalName, stamps }, { merge: true });
    await addDoc(collection(db(), "loyaltyStamps"), { shopId: shop!.id, phone: loyalPhone });
    setMsg(stamps >= shop!.loyaltyStampsForReward ? `🎉 ${loyalName || loyalPhone}: ${stamps} sellos. ¡Recompensa: ${shop!.loyaltyReward}!` : `${loyalName || loyalPhone}: ${stamps}/${shop!.loyaltyStampsForReward} sellos.`);
  }
  return (
    <main className="max-w-3xl mx-auto p-6">
      <div className="flex justify-between items-center"><h1 className="text-3xl font-bold">{shop.name}</h1>
        <button onClick={() => signOut(auth())} className="border px-3 py-2 rounded-lg bg-white">Salir</button></div>
      <p className="text-stone-500">Enlace de reservas: <Link className="underline" href={`/book/${shop.slug}`}>/book/{shop.slug}</Link></p>
      {msg && <p className="mt-3 p-3 bg-white border rounded-xl">{msg}</p>}
      <section className="mt-8"><h2 className="text-xl font-bold mb-3">Agenda</h2>
        <input type="date" className="border rounded-xl p-2 bg-white mb-3" value={date} onChange={(e) => setDate(e.target.value)} />
        {today.length === 0 && <p className="text-stone-500">Sin reservas ese día.</p>}
        {today.map((b) => <div key={b.id} className="bg-white border rounded-xl p-3 mb-2 flex justify-between">
          <span><b>{b.startAt.slice(11, 16)}</b> {b.serviceName} — {b.clientName} ({b.clientPhone})</span>
          <span className="flex gap-2"><button className="text-green-700" onClick={async () => { await updateDoc(doc(db(), "bookings", b.id), { status: "done" }); refresh(shop.id); }}>Hecha</button>
          <button className="text-amber-700" onClick={async () => { await updateDoc(doc(db(), "bookings", b.id), { status: "no_show" }); refresh(shop.id); }}>No vino</button><button className="text-red-600" onClick={() => cancel(b)}>Cancelar</button></span></div>)}
      </section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Reserva manual (teléfono)</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className="border rounded-lg p-2" placeholder="Nombre" value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} />
          <input className="border rounded-lg p-2" placeholder="Teléfono" value={manual.phone} onChange={(e) => setManual({ ...manual, phone: e.target.value })} />
          <select className="border rounded-lg p-2" value={manual.serviceId} onChange={(e) => setManual({ ...manual, serviceId: e.target.value })}>{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select className="border rounded-lg p-2" value={manual.staffId} onChange={(e) => setManual({ ...manual, staffId: e.target.value })}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <input type="time" className="border rounded-lg p-2" value={manual.time} onChange={(e) => setManual({ ...manual, time: e.target.value })} />
          <button onClick={manualBooking} className="bg-stone-900 text-white rounded-lg">Reservar</button>
        </div></section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Servicios</h2>
        {services.map((s) => <div key={s.id} className="flex justify-between py-1"><span>{s.name} · {s.durationMin} min · {s.priceEur} €</span>
          <button className="text-red-600" onClick={async () => { await deleteDoc(doc(db(), "services", s.id)); refresh(shop.id); }}>Borrar</button></div>)}
        <div className="grid grid-cols-4 gap-2 mt-3">
          <input className="border rounded-lg p-2 col-span-2" placeholder="Servicio" value={svc.name} onChange={(e) => setSvc({ ...svc, name: e.target.value })} />
          <input type="number" className="border rounded-lg p-2" value={svc.durationMin} onChange={(e) => setSvc({ ...svc, durationMin: Number(e.target.value) })} />
          <input type="number" className="border rounded-lg p-2" value={svc.priceEur} onChange={(e) => setSvc({ ...svc, priceEur: Number(e.target.value) })} />
        </div><button onClick={addService} className="mt-2 border px-3 py-2 rounded-lg">Añadir servicio</button></section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Profesionales</h2>
        {staff.map((s) => <div key={s.id} className="flex justify-between py-1"><span>{s.name}</span>
          <button className="text-red-600" onClick={async () => { await deleteDoc(doc(db(), "staff", s.id)); refresh(shop.id); }}>Borrar</button></div>)}
        <div className="flex gap-2 mt-3"><input className="border rounded-lg p-2 flex-1" placeholder="Nombre" value={staffName} onChange={(e) => setStaffName(e.target.value)} />
        <button onClick={addStaff} className="border px-3 py-2 rounded-lg">Añadir</button></div></section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Horario semanal</h2>
        {days.map((d, i) => <div key={d.day} className="flex items-center gap-2 py-1 flex-wrap"><span className="w-24">{dayNames[d.day]}</span>
          <input type="time" className="border rounded p-1" value={d.open} onChange={(e) => setDays(days.map((x, j) => j === i ? { ...x, open: e.target.value } : x))} />
          <input type="time" className="border rounded p-1" value={d.close} onChange={(e) => setDays(days.map((x, j) => j === i ? { ...x, close: e.target.value } : x))} />
          <label className="text-sm"><input type="checkbox" checked={d.closed} onChange={(e) => setDays(days.map((x, j) => j === i ? { ...x, closed: e.target.checked } : x))} /> Cerrado</label></div>)}
        <button onClick={saveHours} className="mt-2 border px-3 py-2 rounded-lg">Guardar horario</button></section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Tarjeta de fidelidad</h2>
        <p className="text-sm text-stone-500 mb-2">{shop.loyaltyStampsForReward} sellos = {shop.loyaltyReward}</p>
        <div className="flex gap-2 flex-wrap"><input className="border rounded-lg p-2" placeholder="Nombre" value={loyalName} onChange={(e) => setLoyalName(e.target.value)} />
        <input className="border rounded-lg p-2" placeholder="Teléfono" value={loyalPhone} onChange={(e) => setLoyalPhone(e.target.value)} />
        <button onClick={stamp} className="bg-stone-900 text-white px-4 rounded-lg">Añadir sello</button></div></section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Vacaciones y cierres</h2>
        {closures.map((c) => <div key={c.id} className="flex justify-between py-1"><span>{c.date} {c.reason ?? ""}</span><button className="text-red-600" onClick={async () => { await deleteDoc(doc(db(), "closures", c.id)); refresh(shop.id); }}>Borrar</button></div>)}
        <div className="flex gap-2 mt-2"><input type="date" className="border rounded-lg p-2" value={closureDate} onChange={(e) => setClosureDate(e.target.value)} />
        <button className="border px-3 rounded-lg" onClick={async () => { if (closureDate) { await addDoc(collection(db(), "closures"), { shopId: shop.id, date: closureDate }); refresh(shop.id); } }}>Cerrar ese día</button></div></section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Clientes</h2>
        {clients.length === 0 && <p className="text-stone-500">Aún sin clientes.</p>}
        {clients.map((c) => { const mine = bookings.filter((b) => b.clientPhone === c.phone); const done = mine.filter((b) => b.status === "done" || b.status === "confirmed"); const noShow = mine.filter((b) => b.status === "no_show").length;
          return <div key={c.id} className="flex justify-between py-1 flex-wrap"><span>{c.name} · {c.phone}</span><span className="text-stone-500 text-sm">{done.length} visitas · {noShow} faltas · última {mine[mine.length-1]?.startAt.slice(0,10) ?? "-"}</span></div>; })}</section>
      <section className="mt-8 bg-white border rounded-xl p-4"><h2 className="font-bold mb-3">Informes</h2>
        {(() => { const week = bookings.filter((b) => b.status !== "cancelled"); const noShow = bookings.filter((b) => b.status === "no_show").length;
          const hoursCount: Record<string, number> = {}; week.forEach((b) => { const h = b.startAt.slice(11,13); hoursCount[h] = (hoursCount[h] ?? 0) + 1; });
          const peak = Object.entries(hoursCount).sort((a,b) => b[1]-a[1])[0];
          const returning = clients.filter((c) => bookings.filter((b) => b.clientPhone === c.phone).length > 1).length;
          return <ul className="text-stone-700 space-y-1"><li>Reservas totales: {week.length}</li><li>Hora punta: {peak ? `${peak[0]}:00 (${peak[1]})` : "-"}</li>
          <li>Faltas: {noShow} ({week.length ? Math.round(noShow / week.length * 100) : 0}%)</li><li>Clientes que repiten: {returning}</li></ul>; })()}</section>
    </main>
  );
}
