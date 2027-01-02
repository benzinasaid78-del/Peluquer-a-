"use client";
import { use, useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { CalendarCheck2, Clock3, Maximize, Scissors, UserRound } from "lucide-react";
import { db, firebaseConfigured } from "@/lib/firebase";
import { demoBookings, demoShop, demoStaff } from "@/lib/demo";
import { displayData } from "@/lib/display";
import { findShopBySlug } from "@/lib/shop-lookup";
import { QrBox } from "@/components/qr";
import type { DisplayBooking, Shop } from "@/lib/types";

/** Minutes since midnight in the shop timezone, plus today's date key there. */
function shopNow(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) % 24 * 60 + Number(get("minute")),
    clock: `${get("hour")}:${get("minute")}`,
  };
}
const mins = (iso: string) => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
const hhmm = (iso: string) => iso.slice(11, 16);
function inText(diff: number) {
  if (diff <= 0) return "ahora";
  if (diff < 60) return `en ${diff} min`;
  const h = Math.floor(diff / 60), m = diff % 60;
  return m ? `en ${h} h ${m} min` : `en ${h} h`;
}

export default function DisplayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const demo = !firebaseConfigured;
  const [shop, setShop] = useState<Shop | null>(demo ? demoShop : null);
  const [rows, setRows] = useState<DisplayBooking[]>([]);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  // Clock + countdowns refresh every 20 seconds.
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 20_000);
    return () => clearInterval(t);
  }, []);

  // Keep the TV awake while the display is open.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const acquire = async () => {
      try {
        const nav = navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } };
        lock = (await nav.wakeLock?.request("screen")) ?? null;
      } catch { /* unsupported or denied: the TV's own settings apply */ }
    };
    void acquire();
    const onVis = () => { if (document.visibilityState === "visible") void acquire(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); void lock?.release().catch(() => {}); };
  }, []);

  useEffect(() => {
    if (demo) {
      const names = new Map(demoStaff.map((x) => [x.id, x.name]));
      setRows(demoBookings().map((b) => ({ id: b.id, ...displayData(b, names.get(b.staffId) ?? "") })));
      return;
    }
    let unsub = () => {};
    findShopBySlug(slug)
      .then((s) => {
        if (!s) { setError("not-found"); return; }
        setShop(s);
        // Live: new, cancelled or completed bookings appear without reloading.
        unsub = onSnapshot(
          query(collection(db(), "displayBookings"), where("shopId", "==", s.id)),
          (qs) => setRows(qs.docs.map((d) => ({ id: d.id, ...d.data() }) as DisplayBooking)),
          () => setError("not-activated"),
        );
      })
      .catch(() => setError("connection"));
    return () => unsub();
  }, [demo, slug]);

  const now = useMemo(() => shopNow(shop?.timezone || "Europe/Madrid"), [shop?.timezone, tick]);
  const today = useMemo(
    () => rows
      .filter((r) => r.date === now.date && (r.status === "confirmed" || r.status === "pending"))
      .sort((a, b) => a.startAt.localeCompare(b.startAt)),
    [rows, now.date],
  );
  const current = today.filter((r) => mins(r.startAt) <= now.minutes && now.minutes < mins(r.endAt));
  const upcoming = today.filter((r) => mins(r.startAt) > now.minutes);
  const next = upcoming[0];
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const dateLabel = new Date(now.date + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

  if (!shop) return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#eef4f2] p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f766e] text-white"><Scissors size={26} /></span>
      {error === "not-found" ? (
        <>
          <p className="max-w-xl text-3xl font-semibold text-ink">Este enlace ya no existe</p>
          <p className="max-w-xl text-xl text-ink-2">El salón cambió su enlace de reservas, así que esta dirección antigua dejó de funcionar. Abre PeluBenzi en tu móvil, entra en Configuración → Fidelidad y QR → «Pantalla del salón (TV)» y abre o copia el enlace actual.</p>
        </>
      ) : error === "connection" ? (
        <>
          <p className="max-w-xl text-3xl font-semibold text-ink">Sin conexión con el salón</p>
          <p className="max-w-xl text-xl text-ink-2">Revisa la conexión a internet del televisor y recarga esta página.</p>
        </>
      ) : (
        <p className="max-w-md text-2xl text-ink-2">Cargando la pantalla del salón…</p>
      )}
    </main>
  );

  return (
    <main className="flex min-h-dvh flex-col overflow-x-clip bg-[#eef4f2] text-ink">
      <header className="flex flex-wrap items-end justify-between gap-3 px-6 pb-2 pt-5 sm:px-10">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.18em] text-[#0f766e]">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f766e] text-white"><Scissors size={15} /></span>
            PeluBenzi · Reservas de hoy
          </p>
          <h1 className="mt-1 truncate text-4xl font-semibold tracking-tight sm:text-5xl">{shop.name}</h1>
        </div>
        <div className="text-right">
          <p className="text-5xl font-semibold tabular-nums tracking-tight sm:text-6xl">{now.clock}</p>
          <p className="capitalize text-lg text-muted">{dateLabel}</p>
        </div>
      </header>

      <section className="grid flex-1 gap-5 px-6 py-4 sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Ahora */}
        <div className="flex flex-col rounded-3xl bg-[#0b4f46] p-7 text-white shadow-card sm:p-9">
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-teal-200">Ahora</p>
          {current.length > 0 ? (
            <div className="mt-4 flex flex-1 flex-col justify-center gap-6">
              {current.map((r) => (
                <div key={r.id}>
                  <p className="text-6xl font-semibold leading-none tracking-tight sm:text-7xl">{r.firstName}</p>
                  <p className="mt-3 text-2xl text-teal-50">{r.serviceName}{r.staffName ? ` · con ${r.staffName}` : ""}</p>
                  <p className="mt-1.5 flex items-center gap-2 text-xl text-teal-200">
                    <Clock3 size={20} /> {hhmm(r.startAt)}–{hhmm(r.endAt)} · termina {inText(mins(r.endAt) - now.minutes)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center">
              <p className="text-5xl font-semibold leading-tight tracking-tight sm:text-6xl">
                {next ? "Siguiente cita" : "Sin citas ahora"}
              </p>
              {next ? (
                <>
                  <p className="mt-4 text-3xl text-teal-50">{next.firstName} · {hhmm(next.startAt)}</p>
                  <p className="mt-1.5 text-2xl text-teal-200">{next.serviceName}{next.staffName ? ` · con ${next.staffName}` : ""} · {inText(mins(next.startAt) - now.minutes)}</p>
                </>
              ) : (
                <p className="mt-4 text-2xl text-teal-200">Gracias por vuestra paciencia.</p>
              )}
            </div>
          )}
          <p className="mt-6 border-t border-white/20 pt-4 text-lg text-teal-100">Gracias por vuestra paciencia.</p>
        </div>

        {/* Siguientes */}
        <div className="rounded-3xl bg-white p-6 shadow-card sm:p-8">
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-muted">Siguientes hoy</p>
          {upcoming.length === 0 ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center text-center">
              <CalendarCheck2 size={44} className="text-[#0f766e]" />
              <p className="mt-3 text-3xl font-medium">No quedan citas hoy</p>
              <p className="mt-1 text-xl text-muted">Escanea el código y reserva la tuya.</p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100">
              {upcoming.slice(0, 8).map((r, i) => (
                <li key={r.id} className="flex items-center gap-4 py-3.5 sm:gap-6">
                  <span className="w-24 shrink-0 text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">{hhmm(r.startAt)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-2xl font-medium sm:text-3xl">{r.firstName}</span>
                    <span className="block truncate text-lg text-muted">{r.serviceName}{r.staffName ? ` · ${r.staffName}` : ""}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-4 py-1.5 text-lg font-medium ${i === 0 ? "bg-[#e6f4f0] text-[#0b4f46]" : "bg-zinc-100 text-ink-2"}`}>
                    {i === 0 ? `Siguiente · ${inText(mins(r.startAt) - now.minutes)}` : inText(mins(r.startAt) - now.minutes)}
                  </span>
                </li>
              ))}
              {upcoming.length > 8 && (
                <li className="py-3 text-center text-lg text-muted">…y {upcoming.length - 8} citas más hoy</li>
              )}
            </ul>
          )}
          {error === "not-activated" && <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-center text-lg text-amber-800">Pantalla aún no activada: el dueño debe publicar las reglas de Firestore y abrir su panel una vez. Las reservas de hoy aparecerán aquí automáticamente.</p>}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 px-6 pb-6 sm:px-10">
        <p className="flex items-center gap-2 text-lg text-ink-2">
          <UserRound size={20} className="text-[#0f766e]" />
          ¿Sin cita? Escanea y reserva en menos de un minuto.
        </p>
        <div className="flex items-center gap-4">
          <button
            onClick={() => { void document.documentElement.requestFullscreen?.().catch(() => {}); }}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-base text-ink-2 shadow-card transition hover:bg-zinc-50"
          >
            <Maximize size={17} /> Pantalla completa
          </button>
          <span className="hidden sm:block"><QrBox value={`${origin}/book/${shop.slug}`} size={92} /></span>
        </div>
      </footer>
    </main>
  );
}
