"use client";
import { use, useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { ArrowLeft, ArrowRight, Brush, CalendarCheck2, Check, ChevronLeft, ChevronRight, Clock3, Hand, MapPin, Palette, Phone, Scissors, ShieldCheck, Sparkles, Star } from "lucide-react";
import { db, firebaseConfigured } from "@/lib/firebase";
import { createBooking } from "@/lib/booking";
import { daySlots, dateKey, slotInterval } from "@/lib/availability";
import { defaultDays, demoServices, demoShop, demoStaff } from "@/lib/demo";
import { Avatar, Button, Card, Field, Input, Skeleton, cx } from "@/components/ui";
import { QrBox } from "@/components/qr";
import { BARBER_HERO } from "@/lib/hero-image";
import Link from "next/link";
import type { Closure, OpeningHours, Service, Shop, SlotLock, Staff } from "@/lib/types";

async function load<T>(col: string, shopId: string): Promise<T[]> {
  const snap = await getDocs(query(collection(db(), col), where("shopId", "==", shopId)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}
const REVIEWS = [
  { name: "Miguel Ángel", text: "Reserva en un minuto y sin esperar. El corte, perfecto como siempre.", stars: 5 },
  { name: "Laura Quintana", text: "Me encanta poder elegir hora desde el móvil. Muy puntuales.", stars: 5 },
  { name: "Rubén Aguilar", text: "El recordatorio por WhatsApp me salvó de olvidar la cita.", stars: 4 },
];
const STEPS = ["Servicio", "Profesional", "Fecha y hora", "Tus datos"];
function serviceIcon(svc: Service) {
  const t = `${svc.name} ${svc.category ?? ""}`.toLowerCase();
  if (/barba|afeit/.test(t)) return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden><path d="M12 21c-4.4 0-8-3.6-8-8V7c1.7 1.5 3.7 2.2 5.7 2.1C9 7.6 10.4 7 12 7s3 .6 4.3 2.1C18.3 9.2 20.3 8.5 22 7v6c0 4.4-3.6 8-8 8Zm-4.5-9.5c.8.9 2.2 1.4 4.5 1.4s3.7-.5 4.5-1.4c-.9 2.7-2.4 4.5-4.5 4.5s-3.6-1.8-4.5-4.5Z" transform="translate(-1 0) scale(.92)"/></svg>
  );
  if (/color|tinte|mecha|balayage/.test(t)) return <Palette size={28} />;
  if (/uña|manicura|pedicura/.test(t)) return <Hand size={28} />;
  if (/facial|piel|estética|estetica|tratamiento/.test(t)) return <Sparkles size={28} />;
  if (/peinado|brushing|alisado/.test(t)) return <Brush size={28} />;
  return <Scissors size={28} />;
}

export default function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const demo = !firebaseConfigured;
  const [shop, setShop] = useState<Shop | null>(demo ? { ...demoShop, slug } : null);
  const [services, setServices] = useState<Service[]>(demo ? demoServices.filter((x) => x.active) : []);
  const [staff, setStaff] = useState<Staff[]>(demo ? demoStaff.filter((x) => x.active) : []);
  const [hours, setHours] = useState<OpeningHours | null>(demo ? { id: "demo", shopId: "demo", days: defaultDays } : null);
  const [closures, setClosures] = useState<Closure[]>([]);
  const [locks, setLocks] = useState<SlotLock[]>([]);
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState(demo ? demoServices[0].id : "");
  const [staffId, setStaffId] = useState("any");
  const [weekOffset, setWeekOffset] = useState(0);
  const [date, setDate] = useState(dateKey(new Date()));
  const [time, setTime] = useState("");
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [cardToken, setCardToken] = useState("");

  useEffect(() => {
    if (demo) return;
    (async () => {
      const snap = await getDocs(query(collection(db(), "shops"), where("slug", "==", slug)));
      if (snap.empty) { setMsg("Salón no encontrado."); return; }
      const s = { id: snap.docs[0].id, ...snap.docs[0].data() } as Shop; setShop(s);
      const [sv, st, oh, cl, lk] = await Promise.all([load<Service>("services", s.id), load<Staff>("staff", s.id), load<OpeningHours>("openingHours", s.id), load<Closure>("closures", s.id), load<SlotLock>("slotLocks", s.id)]);
      setServices(sv.filter((x) => x.active)); setStaff(st.filter((x) => x.active));
      setHours(oh[0] ?? null); setClosures(cl); setLocks(lk);
      if (sv[0]) setServiceId(sv[0].id);
    })().catch(() => setMsg("Error cargando el salón."));
  }, [slug, demo]);

  const service = services.find((s) => s.id === serviceId);
  const slots = useMemo(() => {
    if (!service || !hours) return [];
    const day = hours.days.find((d) => d.day === new Date(date + "T12:00:00").getDay());
    const people = staffId === "any" ? staff : staff.filter((s) => s.id === staffId);
    const map = new Map<string, { pid: string; free: boolean }>();
    for (const p of people) for (const s of daySlots(date, day, closures, locks, p.id, service.durationMin, slotInterval(shop))) {
      const cur = map.get(s.t);
      if (!cur) map.set(s.t, { pid: p.id, free: s.free });
      else if (s.free && !cur.free) map.set(s.t, { pid: p.id, free: true });
    }
    return [...map.entries()].sort().map(([t, v]) => ({ t, pid: v.pid, free: v.free }));
  }, [service, hours, date, staffId, staff, closures, locks, shop]);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + weekOffset * 7 + i);
    return { key: dateKey(d), dow: d.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", ""), num: d.getDate(), month: d.toLocaleDateString("es-ES", { month: "short" }).replace(".", "") };
  });

  async function submit() {
    if (!shop || !service || !time || !name.trim() || phone.trim().length < 6) { setMsg("Completa tu nombre y teléfono."); return; }
    const chosen = slots.find((s) => s.t === time && s.free); if (!chosen) return;
    setBusy(true); setMsg("");
    try {
      if (!demo) { const r = await createBooking({ shop, shopId: shop.id, staffId: chosen.pid, staffName: staff.find((x) => x.id === chosen.pid)?.name ?? "", service, date, time, clientName: name, clientPhone: phone, source: "public" }); setCardToken(r.cardToken); }
      setDone(true);
    } catch (e) {
      setMsg(e instanceof Error && e.message === "SLOT_TAKEN" ? "Esa hora acaba de ocuparse. Elige otra, por favor." : "No se pudo reservar. Inténtalo de nuevo.");
      setStep(2); setTime("");
    }
    setBusy(false);
  }

  if (!shop) return <main className="mx-auto max-w-2xl space-y-4 p-6"><Skeleton className="h-44" /><Skeleton className="h-8 w-64" /><Skeleton className="h-64" />{msg && <p className="text-sm text-red-600">{msg}</p>}</main>;
  const staffName = staffId === "any" ? "Cualquiera" : staff.find((x) => x.id === staffId)?.name;

  return (
    <main className="min-h-dvh bg-canvas pb-16">
      <div className="relative overflow-hidden bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BARBER_HERO} alt="" className="absolute inset-0 h-full w-full object-cover object-[72%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/10" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="relative mx-auto max-w-3xl px-5 pb-16 pt-8 sm:pt-12">
          <span className="flex h-16 w-16 items-center justify-center rounded-[1.35rem] bg-white/10 shadow-lg ring-1 ring-white/25 backdrop-blur-md"><Scissors size={30} /></span>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight drop-shadow sm:text-5xl">{shop.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-300">
            {shop.address && <span className="flex items-center gap-1.5"><MapPin size={15} /> {shop.address}</span>}
            {shop.phone && <span className="flex items-center gap-1.5"><Phone size={15} /> {shop.phone}</span>}
            <span className="flex items-center gap-1.5 text-base"><Star size={18} className="fill-amber-400 text-amber-400" /> 4,9 · 212 reseñas</span>
          </p>
          <p className="mt-3 max-w-md text-base leading-relaxed text-zinc-100">Reserva tu cita en menos de un minuto, sin registro y sin llamadas. Te avisamos antes de tu hora.</p>
          {demo && <span className="mt-4 inline-block rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-400/30">Página de demostración</span>}
        </div>
        <svg className="absolute -bottom-1 left-0 h-8 w-full text-[#d4a24a]" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden><path d="M0 45 C 360 5, 1080 60, 1440 18 L1440 60 L0 60 Z" fill="currentColor" opacity=".9"/></svg>
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-5">
        {done ? (
          <Card className="anim-rise relative z-10 -mt-10 rounded-[1.75rem] p-8 text-center shadow-xl">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent"><CalendarCheck2 size={30} /></span>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight">¡Reserva confirmada!</h2>
            <p className="mx-auto mt-2 max-w-sm text-[15px] text-muted">{name}, te esperamos el <b className="text-ink">{new Date(date + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}</b> a las <b className="text-ink">{time}</b> para {service?.name?.toLowerCase()} con {staffName === "Cualquiera" ? "nuestro equipo" : staffName}.</p>
            <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2 text-center">
              {[["Servicio", service?.name ?? ""], ["Duración", `${service?.durationMin} min`], ["Precio", `${service?.priceEur} €`]].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-canvas p-3"><p className="truncate text-sm font-semibold">{v}</p><p className="text-xs text-muted">{k}</p></div>
              ))}
            </div>
            <p className="mt-5 flex items-center justify-center gap-1.5 text-[13px] text-muted"><ShieldCheck size={15} className="text-accent" /> Recibirás un recordatorio antes de tu cita.</p>
            {cardToken && (
              <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-line bg-canvas p-5">
                <p className="font-semibold">Tu tarjeta de fidelidad</p>
                <p className="mt-1 text-sm text-muted">Guárdala en tu móvil y enseña el código en cada visita para sumar sellos.</p>
                <div className="mt-4"><QrBox value={`${window.location.origin}/card/${cardToken}`} size={150} /></div>
                <Link href={`/card/${cardToken}`}><Button variant="accent" className="mt-4 w-full">Abrir mi tarjeta</Button></Link>
              </div>
            )}
            <Button variant="secondary" className="mt-5" onClick={() => { setDone(false); setStep(0); setTime(""); }}>Hacer otra reserva</Button>
          </Card>
        ) : (
          <Card className="anim-rise relative z-10 -mt-10 overflow-hidden rounded-[1.75rem] shadow-xl">
            <div className="px-5 pb-2 pt-6 sm:px-7">
              <ol className="flex items-center gap-1 sm:gap-2">
                {STEPS.map((label, i) => (
                  <li key={label} className="flex flex-1 items-center gap-1 sm:gap-2">
                    <button onClick={() => i < step && setStep(i)} className={cx("flex shrink-0 items-center gap-2", i < step && "cursor-pointer")}>
                      <span className={cx("flex h-11 w-11 items-center justify-center rounded-full text-base font-semibold transition", i < step ? "bg-accent text-white" : i === step ? "bg-ink text-white" : "bg-zinc-100 text-muted")}>{i < step ? <Check size={18} /> : i + 1}</span>
                      <span className={cx("hidden text-[13px] font-medium sm:block", i === step ? "text-ink" : "text-muted")}>{label}</span>
                    </button>
                    {i < STEPS.length - 1 && <span className={cx("h-px flex-1", i < step ? "bg-accent" : "bg-line")} />}
                  </li>
                ))}
              </ol>
            </div>

            <div className="px-5 py-5 sm:px-7 sm:py-6">
              {step === 0 && (
                <div className="anim-rise space-y-3">
                  <h2 className="mb-4 text-2xl font-semibold tracking-tight">Elige un servicio</h2>
                  {services.map((svc) => (
                    <button key={svc.id} onClick={() => { setServiceId(svc.id); setTime(""); }} className={cx("flex w-full cursor-pointer items-center gap-3 rounded-3xl border-2 p-4 text-left transition hover:shadow-card sm:gap-4 sm:p-5", serviceId === svc.id ? "border-[#2f7d6b] bg-[#eef7f3]" : "border-line bg-surface hover:border-zinc-300")}>
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#f3ead9] text-ink">{serviceIcon(svc)}</span>
                      <span className="min-w-0 flex-1"><span className="block text-lg font-medium leading-snug sm:text-xl">{svc.name}</span><span className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Clock3 size={15} /> {svc.durationMin} min{svc.category ? ` · ${svc.category}` : ""}</span></span>
                      <span className="shrink-0 text-2xl font-semibold tracking-tight">{svc.priceEur} €</span>
                      <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition", serviceId === svc.id ? "border-[#2f7d6b] bg-[#2f7d6b] text-white" : "border-zinc-300 text-transparent")}><Check size={18} /></span>
                    </button>
                  ))}
                  {services.length === 0 && <p className="py-8 text-center text-sm text-muted">Este salón aún no ha publicado servicios.</p>}
                </div>
              )}

              {step === 1 && (
                <div className="anim-rise">
                  <h2 className="mb-4 text-2xl font-semibold tracking-tight">¿Con quién?</h2>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <button onClick={() => { setStaffId("any"); setTime(""); }} className={cx("cursor-pointer rounded-xl border p-4 text-center transition hover:shadow-card", staffId === "any" ? "border-[#2f7d6b] bg-[#eef7f3]" : "border-line")}>
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-white"><Scissors size={20} /></span>
                      <span className="mt-2 block text-sm font-medium">Cualquiera</span><span className="text-xs text-muted">Primera hora libre</span>
                    </button>
                    {staff.map((person) => (
                      <button key={person.id} onClick={() => { setStaffId(person.id); setTime(""); }} className={cx("cursor-pointer rounded-xl border p-4 text-center transition hover:shadow-card", staffId === person.id ? "border-[#2f7d6b] bg-[#eef7f3]" : "border-line")}>
                        <span className="flex justify-center"><Avatar name={person.name} size={48} /></span>
                        <span className="mt-2 block text-sm font-medium">{person.name}</span><span className="text-xs text-muted">{person.role ?? "Profesional"}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="anim-rise">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-semibold tracking-tight">Fecha y hora</h2>
                    <span className="flex gap-1">
                      <Button variant="secondary" className="px-2 py-1.5" disabled={weekOffset === 0} onClick={() => setWeekOffset(weekOffset - 1)} aria-label="Semana anterior"><ChevronLeft size={16} /></Button>
                      <Button variant="secondary" className="px-2 py-1.5" disabled={weekOffset >= 3} onClick={() => setWeekOffset(weekOffset + 1)} aria-label="Semana siguiente"><ChevronRight size={16} /></Button>
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {weekDays.map((d) => (
                      <button key={d.key} onClick={() => { setDate(d.key); setTime(""); }} className={cx("cursor-pointer rounded-xl border py-2.5 text-center transition hover:shadow-card", date === d.key ? "border-ink bg-ink text-white" : "border-line bg-surface")}>
                        <span className={cx("block text-[11px] font-medium uppercase", date === d.key ? "text-zinc-300" : "text-muted")}>{d.dow}</span>
                        <span className="block text-base font-semibold leading-tight">{d.num}</span>
                        <span className={cx("block text-[11px]", date === d.key ? "text-zinc-300" : "text-muted")}>{d.month}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mb-2 mt-5 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Horarios · {new Date(date + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}</h3>
                    <span className="flex items-center gap-3 text-[11px] text-muted">
                      <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm border border-line bg-surface" /> Libre</span>
                      <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm border border-zinc-200 bg-zinc-100" /> Ocupado</span>
                    </span>
                  </div>
                  {slots.length === 0 ? <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">El salón no abre este día. Prueba con otro día.</p> : (
                    <>
                      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                        {slots.map(({ t, free }) => (
                          <button key={t} disabled={!free} aria-disabled={!free} title={free ? undefined : "Ocupado"} onClick={() => free && setTime(t)} className={cx("rounded-lg border py-2.5 text-sm font-medium tabular-nums transition", !free ? "cursor-not-allowed border-zinc-100 bg-zinc-50 text-zinc-300 line-through decoration-zinc-300" : time === t ? "cursor-pointer border-[#2f7d6b] bg-[#2f7d6b] text-white shadow-card active:scale-95" : "cursor-pointer border-line bg-surface hover:border-zinc-300 hover:bg-zinc-50 active:scale-95")}>{t}</button>
                        ))}
                      </div>
                      {!slots.some((s) => s.free) && <p className="mt-3 text-center text-sm text-muted">Sin horas libres este día. Prueba con otro día o profesional.</p>}
                    </>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="anim-rise">
                  <h2 className="mb-4 text-2xl font-semibold tracking-tight">Tus datos</h2>
                  <div className="mb-4 rounded-xl border border-line bg-canvas p-4 text-sm">
                    <p className="font-medium">{service?.name} · {service?.priceEur} €</p>
                    <p className="mt-0.5 capitalize text-muted">{new Date(date + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} a las {time} · {staffName}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nombre"><Input autoFocus placeholder="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} /></Field>
                    <Field label="Teléfono" hint="Solo para gestionar tu reserva y avisarte."><Input placeholder="600 000 000" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
                  </div>
                </div>
              )}

              {msg && <p className="anim-rise mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{msg}</p>}

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
                {step > 0 ? <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Atrás</Button> : <span className="flex items-center gap-1.5 text-[13px] text-muted"><ShieldCheck size={15} className="text-accent" /> Sin registro</span>}
                {step < 3 ? (
                  <Button className="rounded-2xl bg-ink px-8 py-3.5 text-base hover:bg-zinc-800" disabled={(step === 0 && !serviceId) || (step === 2 && !time)} onClick={() => setStep(step + 1)}>Continuar <ArrowRight size={18} /></Button>
                ) : (
                  <Button className="rounded-2xl bg-ink px-8 py-3.5 text-base hover:bg-zinc-800" disabled={busy || !name.trim() || phone.trim().length < 6} onClick={submit}>{busy ? "Reservando…" : "Confirmar reserva"}</Button>
                )}
              </div>
            </div>
          </Card>
        )}

        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight"><Star size={24} className="fill-amber-400 text-amber-400" /> Lo que dicen nuestros clientes</h2>
          <div className="mt-4 grid gap-3">
            {REVIEWS.map((r) => (
              <Card key={r.name} className="flex items-center gap-4 rounded-3xl p-5">
                <span className="min-w-0 flex-1">
                  <span className="flex gap-1">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={18} className={i < r.stars ? "fill-amber-400 text-amber-400" : "text-zinc-300"} />)}</span>
                  <span className="mt-2 block text-base italic leading-relaxed text-ink-2">“{r.text}”</span>
                  <span className="mt-2 block text-sm font-medium">{r.name}</span>
                </span>
                <Avatar name={r.name} size={72} />
              </Card>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-zinc-400">Reservas con PeluBenzi · {shop.loyaltyStampsForReward} sellos = {shop.loyaltyReward}</p>
        </section>
      </div>
    </main>
  );
}
