"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BarChart3, Bell, BellRing, CalendarDays, CalendarRange, ChevronDown, ChevronRight, ChevronsUpDown, CircleHelp, CreditCard, Home, LogOut, Menu, Plus, Scissors, Search, Settings, Sparkles, Stamp, Users, UserRound, Volume2, VolumeX, X } from "lucide-react";
import { fmtDate, useStore } from "@/lib/store";
import type { Booking } from "@/lib/types";
import { Avatar, Badge, Button, Dropdown, IconButton, Input, MenuItem, Modal, Field, Select, cx } from "./ui";
import { dateKey } from "@/lib/availability";

export const NAV = [
  { href: "/dashboard", label: "Inicio", icon: Home },
  { href: "/dashboard/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/dashboard/reservas", label: "Reservas", icon: CalendarRange },
  { href: "/dashboard/clientes", label: "Clientes", icon: Users },
  { href: "/dashboard/fidelidad", label: "Fidelidad", icon: Stamp },
  { href: "/dashboard/servicios", label: "Servicios", icon: Scissors },
  { href: "/dashboard/empleados", label: "Empleados", icon: UserRound },
  { href: "/dashboard/estadisticas", label: "Estadísticas", icon: BarChart3 },
  { href: "/dashboard/configuracion", label: "Configuración", icon: Settings },
];

/** Booking creation time in ms (Firestore Timestamp, ISO string or number). */
function createdMs(b: Booking): number {
  const c = b.createdAt as { toMillis?: () => number; seconds?: number } | string | number | null | undefined;
  if (!c) return 0;
  if (typeof c === "number") return c;
  if (typeof c === "string") return Date.parse(c) || 0;
  if (typeof c.toMillis === "function") return c.toMillis();
  if (typeof c.seconds === "number") return c.seconds * 1000;
  return 0;
}

export function Logo({ dark }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-card"><Scissors size={16} /></span>
      <span className={cx("text-[15px] font-semibold tracking-tight", dark && "text-white")}>PeluBenzi</span>
    </span>
  );
}

export function NewBookingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const [form, setForm] = useState({ name: "", phone: "", date: dateKey(new Date()), time: "10:00", serviceId: "", staffId: "" });
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!form.name.trim() || form.phone.trim().length < 6) { s.toast("Pon nombre y teléfono del cliente"); return; }
    setBusy(true);
    const ok = await s.addBooking({ ...form, serviceId: form.serviceId || s.services[0]?.id || "", staffId: form.staffId || s.staff[0]?.id || "" });
    setBusy(false);
    if (ok) { onClose(); setForm({ ...form, name: "", phone: "" }); }
  }
  return (
    <Modal open={open} onClose={onClose} title="Nueva reserva" sub="Para clientes que llaman o vienen al salón.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Cliente"><Input placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Teléfono"><Input placeholder="600 000 000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <Field label="Servicio"><Select value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })}>{s.services.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name} · {x.durationMin} min · {x.priceEur} €</option>)}</Select></Field>
        <Field label="Empleado"><Select value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })}>{s.staff.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
        <Field label="Fecha"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
        <Field label="Hora"><Input type="time" step={(s.shop?.slotIntervalMinutes ?? 60) * 60} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button disabled={busy} onClick={submit}>{busy ? "Guardando…" : "Crear reserva"}</Button></div>
    </Modal>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  const s = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [newOpen, setNewOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = NAV.find((n) => n.href === pathname) ?? NAV[0];
  const pending = s.bookings.filter((b) => b.status === "pending").length;
  const results = query.trim() ? [
    ...s.clients.filter((c) => c.name.toLowerCase().includes(query.toLowerCase())).slice(0, 4).map((c) => ({ label: c.name, sub: c.phone, href: "/dashboard/clientes" })),
    ...s.services.filter((x) => x.name.toLowerCase().includes(query.toLowerCase())).slice(0, 3).map((x) => ({ label: x.name, sub: `${x.durationMin} min · ${x.priceEur} €`, href: "/dashboard/servicios" })),
    ...s.staff.filter((x) => x.name.toLowerCase().includes(query.toLowerCase())).slice(0, 3).map((x) => ({ label: x.name, sub: x.role ?? "", href: "/dashboard/empleados" })),
  ] : [];

  // --- New-booking alerts: sound + card + bell counter, in-panel only ---
  const [unseen, setUnseen] = useState<Booking[]>([]);
  const [alertCards, setAlertCards] = useState<{ id: string; bookings: Booking[] }[]>([]);
  const [soundOn, setSoundOn] = useState(true);
  const [audioReady, setAudioReady] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const pendingSoundRef = useRef(false);
  const soundOnRef = useRef(true);
  const initShopRef = useRef<string | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const lastSeenRef = useRef(0);

  useEffect(() => {
    const on = window.localStorage.getItem("pelubenzi:alertSound") !== "off";
    setSoundOn(on); soundOnRef.current = on;
  }, []);

  const playNotes = useCallback(() => {
    const ctx = audioRef.current;
    if (!ctx || ctx.state !== "running") return false;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 12;
    const master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    // Three clear rising tones, twice: loud enough to hear across the salon.
    [0, 0.95].forEach((round) => {
      [784, 1046.5, 1318.5].forEach((freq, i) => {
        const t = ctx.currentTime + round + i * 0.22;
        const osc = ctx.createOscillator(); osc.type = "triangle"; osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.6, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        osc.connect(g); g.connect(master);
        osc.start(t); osc.stop(t + 0.32);
      });
    });
    return true;
  }, []);

  const ensureAudio = useCallback(async () => {
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      if (audioRef.current.state !== "running") await audioRef.current.resume();
      const ok = audioRef.current.state === "running";
      setAudioReady(ok);
      return ok;
    } catch { return false; }
  }, []);

  const playAlert = useCallback(() => {
    if (!soundOnRef.current) return;
    try { navigator.vibrate?.([200, 100, 200]); } catch { /* no vibrate */ }
    void ensureAudio().then((ok) => {
      if (ok) { pendingSoundRef.current = false; playNotes(); }
      else pendingSoundRef.current = true; // plays on the owner's first tap
    });
  }, [ensureAudio, playNotes]);

  // Browsers block sound before a user gesture: unlock on first tap/key,
  // and if an alert arrived meanwhile, play it then so it never passes silently.
  useEffect(() => {
    const unlock = () => {
      const shouldPlay = pendingSoundRef.current;
      void ensureAudio().then((ok) => {
        if (ok && shouldPlay && soundOnRef.current) { pendingSoundRef.current = false; playNotes(); }
      });
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, [ensureAudio, playNotes]);

  const shopId = s.shop?.id;
  useEffect(() => {
    if (!shopId || s.loading) return;
    const key = `pelubenzi:lastSeenBookingAt:${shopId}`;
    const isAlertable = (b: Booking) => b.source === "public" && b.status !== "cancelled" && createdMs(b) > lastSeenRef.current;
    if (initShopRef.current !== shopId) {
      initShopRef.current = shopId;
      seenIdsRef.current = new Set(s.bookings.map((b) => b.id));
      const stored = window.localStorage.getItem(key);
      if (stored === null) {
        // First activation ever: existing bookings count as already seen,
        // alerts start from now instead of flooding the owner.
        lastSeenRef.current = Math.max(Date.now(), ...s.bookings.map(createdMs));
        window.localStorage.setItem(key, String(lastSeenRef.current));
        return;
      }
      lastSeenRef.current = Number(stored) || 0;
      const fresh = s.bookings.filter(isAlertable).sort((a, b) => createdMs(b) - createdMs(a));
      if (fresh.length) {
        setUnseen(fresh);
        setAlertCards([{ id: `open-${Date.now()}`, bookings: fresh }]);
        playAlert();
      }
      return;
    }
    const fresh = s.bookings.filter((b) => !seenIdsRef.current.has(b.id) && isAlertable(b))
      .sort((a, b) => createdMs(b) - createdMs(a));
    s.bookings.forEach((b) => seenIdsRef.current.add(b.id));
    if (fresh.length) {
      setUnseen((prev) => [...fresh, ...prev.filter((p) => !fresh.some((f) => f.id === p.id))]);
      setAlertCards((prev) => [{ id: fresh.map((f) => f.id).join("-"), bookings: fresh }, ...prev].slice(0, 3));
      playAlert();
    }
  }, [shopId, s.loading, s.bookings, playAlert]);

  const markSeen = useCallback(() => {
    if (shopId) {
      lastSeenRef.current = Math.max(Date.now(), lastSeenRef.current, ...s.bookings.map(createdMs));
      window.localStorage.setItem(`pelubenzi:lastSeenBookingAt:${shopId}`, String(lastSeenRef.current));
    }
    setUnseen([]); setAlertCards([]);
    router.push("/dashboard/reservas");
  }, [shopId, s.bookings, router]);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const on = !soundOn;
    setSoundOn(on); soundOnRef.current = on;
    window.localStorage.setItem("pelubenzi:alertSound", on ? "on" : "off");
    if (on) void ensureAudio().then((ok) => { if (ok) playNotes(); });
    else pendingSoundRef.current = false;
  };

  const staffName = (b: Booking) => s.staff.find((x) => x.id === b.staffId)?.name ?? "";
  const bookingLine = (b: Booking) => `${b.serviceName}${staffName(b) ? ` · ${staffName(b)}` : ""} · ${fmtDate(b.startAt.slice(0, 10))} · ${b.startAt.slice(11, 16)}`;

  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [menuOpen]);

  const navLink = (n: (typeof NAV)[number], compact = false) => {
    const active = pathname === n.href;
    return (
      <Link key={n.href} href={n.href} title={n.label}
        className={cx("group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-sm transition-all duration-150", active ? "bg-zinc-900 font-medium text-white shadow-card" : "text-ink-2 hover:bg-zinc-100 hover:text-ink", compact && "justify-center px-0")}>
        <n.icon size={17} className={active ? "text-teal-300" : "text-muted group-hover:text-ink"} />
        {!compact && <span className="flex-1">{n.label}</span>}
        {!compact && n.href.endsWith("reservas") && pending > 0 && <span className={cx("rounded-full px-1.5 text-[11px] font-semibold", active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800")}>{pending}</span>}
      </Link>
    );
  };

  return (
    <div className="min-h-dvh">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-14 items-center px-4"><Logo /></div>
        <div className="px-3 pb-2">
          <Dropdown align="left" trigger={
            <span className="flex w-[216px] items-center gap-2.5 rounded-lg border border-line bg-canvas px-2.5 py-2 text-left transition hover:bg-zinc-100">
              <Avatar name={s.shop?.name ?? "Salón"} size={28} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-tight">{s.shop?.name ?? "Mi salón"}</span><span className="block truncate text-xs text-muted">/book/{s.shop?.slug}</span></span>
              <ChevronsUpDown size={15} className="text-muted" />
            </span>}>
            <MenuItem onClick={() => router.push(`/book/${s.shop?.slug}`)}><Sparkles size={15} /> Ver página pública</MenuItem>
            <MenuItem onClick={() => router.push("/dashboard/configuracion")}><Settings size={15} /> Configuración del negocio</MenuItem>
          </Dropdown>
        </div>
        <div className="px-3 pb-1"><Button onClick={() => setNewOpen(true)} className="w-full"><Plus size={16} /> Nueva reserva</Button></div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">{NAV.map((n) => navLink(n))}</nav>
        <div className="space-y-0.5 border-t border-line px-3 py-3">
          <Link href="/dashboard/configuracion" className="flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-sm text-ink-2 transition hover:bg-zinc-100"><CreditCard size={17} className="text-muted" /> Suscripción <Badge tone="teal">Pro</Badge></Link>
          <button onClick={() => s.toast("Soporte: escríbenos desde tu email de cuenta")} className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-sm text-ink-2 transition hover:bg-zinc-100"><CircleHelp size={17} className="text-muted" /> Ayuda y soporte</button>
          <div className="flex items-center gap-2.5 px-2.5 pt-2">
            <Avatar name={s.ownerName} size={30} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium leading-tight">{s.ownerName}</span><span className="block text-xs text-muted">{s.demo ? "Cuenta demo" : "Propietario"}</span></span>
            {!s.demo && <IconButton label="Salir" onClick={() => s.logout()}><LogOut size={16} /></IconButton>}
          </div>
        </div>
      </aside>

      {/* Sidebar tablet */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 flex-col items-center border-r border-line bg-surface py-3 md:flex lg:hidden">
        <span className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white"><Scissors size={16} /></span>
        <button onClick={() => setNewOpen(true)} aria-label="Nueva reserva" title="Nueva reserva" className="mb-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-ink text-white shadow-card transition active:scale-95"><Plus size={18} /></button>
        <nav className="flex flex-1 flex-col gap-1">{NAV.map((n) => navLink(n, true))}</nav>
        <Avatar name={s.ownerName} size={30} />
      </aside>

      <div className="md:pl-16 lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-1.5 border-b border-line bg-surface/85 px-3 backdrop-blur-md sm:px-6">
          <button onClick={() => setMenuOpen(true)} aria-label="Abrir menú" aria-expanded={menuOpen}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink transition hover:bg-zinc-100 active:scale-95 md:hidden">
            <Menu size={21} />
          </button>
          <span className="lg:hidden"><Logo /></span>
          <div className="hidden min-w-0 lg:block">
            <p className="flex items-center gap-1.5 text-[13px] text-muted">{s.shop?.name} <span>/</span> <span className="font-medium text-ink">{current.label}</span></p>
          </div>
          <div className="flex-1" />
          {s.demo && <Badge tone="amber">Modo demo</Badge>}
          <button onClick={() => setSearchOpen(true)} className="hidden cursor-pointer items-center gap-2 rounded-lg border border-line bg-canvas py-1.5 pl-2.5 pr-2 text-[13px] text-muted transition hover:bg-zinc-100 sm:flex">
            <Search size={15} /> Buscar… <kbd className="rounded border border-line bg-surface px-1 text-[10px] font-medium">⌘K</kbd>
          </button>
          <IconButton label="Buscar" className="sm:hidden" onClick={() => setSearchOpen(true)}><Search size={18} /></IconButton>
          <Dropdown trigger={<span className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-zinc-100 hover:text-ink"><Bell size={18} />{unseen.length > 0
            ? <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-surface">{unseen.length > 9 ? "9+" : unseen.length}</span>
            : pending > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-surface" />}</span>}>
            <div className="w-72 px-2.5 py-2">
              <p className="text-sm font-semibold">Notificaciones</p>
              {unseen.length > 0 ? (
                <>
                  <p className="mt-1 text-[13px] font-medium text-red-600">{unseen.length === 1 ? "1 reserva nueva sin ver" : `${unseen.length} reservas nuevas sin ver`}</p>
                  <div className="mt-2 space-y-2">
                    {unseen.slice(0, 5).map((b) => (
                      <div key={b.id} className="rounded-lg bg-zinc-50 px-2.5 py-2">
                        <p className="text-[13px] font-semibold">{b.clientName}</p>
                        <p className="text-xs text-muted">{bookingLine(b)}</p>
                      </div>
                    ))}
                  </div>
                  <Button className="mt-2.5 w-full" onClick={markSeen}>Ver reservas</Button>
                </>
              ) : (
                <p className="mt-1 text-[13px] text-muted">{pending > 0 ? `Tienes ${pending} reserva(s) pendiente(s) de confirmar.` : "Sin novedades. Todo en orden."}</p>
              )}
              {pending > 0 && unseen.length === 0 && <Button variant="secondary" className="mt-2 w-full" onClick={() => router.push("/dashboard/reservas")}>Ver reservas</Button>}
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                <span className="flex items-center gap-1.5 text-[13px] text-ink-2">{soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />} Sonido de aviso</span>
                <button onClick={toggleSound} className={cx("cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition", soundOn ? "bg-teal-50 text-teal-800" : "bg-zinc-100 text-muted")}>
                  {soundOn ? "Activado" : "Silenciado"}
                </button>
              </div>
              {soundOn && !audioReady && (
                <button onClick={(e) => { e.stopPropagation(); void ensureAudio().then((ok) => { if (ok) { pendingSoundRef.current = false; playNotes(); } }); }}
                  className="mt-2 w-full cursor-pointer rounded-lg bg-amber-50 px-2.5 py-2 text-[13px] font-medium text-amber-800 transition hover:bg-amber-100">
                  Activar sonido
                </button>
              )}
            </div>
          </Dropdown>
          <Dropdown trigger={<span className="flex items-center gap-1 rounded-full p-0.5 transition hover:bg-zinc-100"><Avatar name={s.ownerName} size={30} /><ChevronDown size={14} className="text-muted" /></span>}>
            <div className="px-2.5 py-2"><p className="text-sm font-medium">{s.ownerName}</p><p className="text-xs text-muted">{s.demo ? "Cuenta demo" : s.user?.email}</p></div>
            <MenuItem onClick={() => router.push("/dashboard/configuracion")}><Settings size={15} /> Configuración</MenuItem>
            {!s.demo && <MenuItem danger onClick={() => s.logout()}><LogOut size={15} /> Cerrar sesión</MenuItem>}
          </Dropdown>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1200px] px-4 pb-24 pt-6 sm:px-6 md:pb-10">{children}</main>
      </div>

      {/* Drawer móvil: todas las secciones */}
      <div className={cx("fixed inset-0 z-40 md:hidden", menuOpen ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!menuOpen}>
        <button aria-label="Cerrar menú" tabIndex={menuOpen ? 0 : -1} onClick={() => setMenuOpen(false)}
          className={cx("absolute inset-0 h-full w-full cursor-pointer bg-zinc-950/45 backdrop-blur-[2px] transition-opacity duration-300", menuOpen ? "opacity-100" : "opacity-0")} />
        <aside role="dialog" aria-modal="true" aria-label="Menú principal"
          className={cx("absolute inset-y-0 left-0 flex w-[84vw] max-w-[320px] flex-col bg-surface shadow-pop transition-transform duration-300 ease-out", menuOpen ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex items-start gap-3 border-b border-line px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <Avatar name={s.shop?.name ?? "Salón"} size={44} />
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="truncate text-[15px] font-semibold leading-tight">{s.shop?.name ?? "Mi salón"}</p>
              <p className="mt-0.5 truncate text-[13px] text-muted">{s.ownerName} · Propietario</p>
              {s.shop?.slug && <p className="truncate text-xs text-muted">/book/{s.shop.slug}</p>}
            </div>
            <button onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" tabIndex={menuOpen ? 0 : -1}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition hover:bg-zinc-100 hover:text-ink active:scale-95">
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3">
            {[
              { title: "Principal", items: [NAV[0], NAV[1], NAV[2]] },
              { title: "Gestión", items: [NAV[3], NAV[4], NAV[5], NAV[6]] },
              { title: "Negocio", items: [NAV[7], NAV[8]] },
            ].map((group) => (
              <div key={group.title} className="mb-4 last:mb-1">
                <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{group.title}</p>
                <div className="space-y-0.5">
                  {group.items.map((n) => {
                    const active = pathname === n.href;
                    return (
                      <Link key={n.href} href={n.href} tabIndex={menuOpen ? 0 : -1} aria-current={active ? "page" : undefined}
                        className={cx("flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] transition active:scale-[0.99]",
                          active ? "bg-zinc-900 font-medium text-white shadow-card" : "text-ink-2 hover:bg-zinc-100 hover:text-ink")}>
                        <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", active ? "bg-white/10 text-teal-300" : "bg-zinc-100 text-muted")}>
                          <n.icon size={18} />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{n.label}</span>
                        {n.href.endsWith("reservas") && pending > 0 && (
                          <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-semibold", active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800")}>{pending}</span>
                        )}
                        <ChevronRight size={16} className={active ? "text-white/50" : "text-zinc-300"} />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="space-y-0.5 border-t border-line px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button tabIndex={menuOpen ? 0 : -1} onClick={() => { setMenuOpen(false); router.push(`/book/${s.shop?.slug}`); }}
              className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[15px] text-ink-2 transition hover:bg-zinc-100 hover:text-ink">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-muted"><Sparkles size={18} /></span>
              Ver página pública
            </button>
            {!s.demo && (
              <button tabIndex={menuOpen ? 0 : -1} onClick={() => { setMenuOpen(false); s.logout(); }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[15px] text-red-600 transition hover:bg-red-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500"><LogOut size={18} /></span>
                Cerrar sesión
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom nav mobile: solo secciones principales */}
      <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5">
          {[NAV[0], NAV[1], null, NAV[2], NAV[8]].map((n) => n === null ? (
            <button key="new" onClick={() => setNewOpen(true)} aria-label="Nueva reserva" className="flex min-h-14 cursor-pointer flex-col items-center justify-center py-1.5">
              <span className="-mt-5 flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white shadow-pop transition active:scale-95"><Plus size={20} /></span>
              <span className="mt-0.5 text-[10px] font-medium text-muted">Nueva</span>
            </button>
          ) : (
            <Link key={n.href} href={n.href} aria-current={pathname === n.href ? "page" : undefined}
              className={cx("relative flex min-h-14 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition", pathname === n.href ? "text-accent" : "text-muted")}>
              {pathname === n.href && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />}
              <n.icon size={20} />{n.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* New-booking alert cards: tap to open Reservas and clear the counter */}
      {alertCards.length > 0 && (
        <div className="fixed inset-x-3 bottom-20 z-[70] space-y-2 sm:inset-x-auto sm:right-5 sm:w-96 md:bottom-6" role="alert" aria-live="assertive">
          {alertCards.map((card) => (
            <div key={card.id} onClick={markSeen}
              className="anim-toast relative cursor-pointer rounded-2xl border border-teal-700/30 bg-zinc-900 p-4 pr-11 text-white shadow-pop transition active:scale-[0.99]">
              <button aria-label="Cerrar aviso" onClick={(e) => { e.stopPropagation(); setAlertCards((p) => p.filter((c) => c.id !== card.id)); }}
                className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white">
                <X size={16} />
              </button>
              <p className="flex items-center gap-2 text-[15px] font-semibold">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-500/20 text-teal-300"><BellRing size={17} /></span>
                {card.bookings.length === 1 ? "¡Nueva reserva!" : `¡${card.bookings.length} reservas nuevas!`}
              </p>
              <div className="mt-2 space-y-1.5">
                {card.bookings.slice(0, 3).map((b) => (
                  <p key={b.id} className="text-sm leading-snug">
                    <span className="font-semibold">{b.clientName}</span>
                    <span className="block text-[13px] text-white/70">{bookingLine(b)}</span>
                  </p>
                ))}
                {card.bookings.length > 3 && <p className="text-[13px] text-white/70">y {card.bookings.length - 3} más…</p>}
              </div>
              <p className="mt-2.5 text-xs font-medium text-teal-300">
                {soundOn && !audioReady ? "Toca para activar el sonido y ver las reservas" : "Toca para ver las reservas"}
              </p>
            </div>
          ))}
        </div>
      )}

      <NewBookingModal open={newOpen} onClose={() => setNewOpen(false)} />
      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="Buscar" sub="Clientes, servicios y empleados.">
        <Input autoFocus placeholder="Escribe para buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="mt-3 space-y-1">
          {results.map((r, i) => (
            <button key={i} onClick={() => { setSearchOpen(false); router.push(r.href); }} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-zinc-100">
              <Avatar name={r.label} size={28} /><span><span className="block text-sm font-medium">{r.label}</span><span className="block text-xs text-muted">{r.sub}</span></span>
            </button>
          ))}
          {query && results.length === 0 && <p className="px-2 py-4 text-sm text-muted">Sin resultados para «{query}».</p>}
        </div>
        <button onClick={() => setSearchOpen(false)} className="mt-2 flex cursor-pointer items-center gap-1 text-xs text-muted hover:text-ink"><X size={13} /> Cerrar</button>
      </Modal>
    </div>
  );
}

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="anim-rise mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-[22px] font-semibold tracking-tight sm:text-2xl">{title}</h1>{sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}</div>
      {action}
    </div>
  );
}
