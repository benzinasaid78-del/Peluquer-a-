"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BarChart3, Bell, CalendarDays, CalendarRange, ChevronDown, ChevronsUpDown, CircleHelp, CreditCard, Home, LogOut, Plus, Scissors, Search, Settings, Sparkles, Stamp, Users, UserRound, X } from "lucide-react";
import { useStore } from "@/lib/store";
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

export function Logo({ dark }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-card"><Scissors size={16} /></span>
      <span className={cx("text-[15px] font-semibold tracking-tight", dark && "text-white")}>CitaPro</span>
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = NAV.find((n) => n.href === pathname) ?? NAV[0];
  const pending = s.bookings.filter((b) => b.status === "pending").length;
  const results = query.trim() ? [
    ...s.clients.filter((c) => c.name.toLowerCase().includes(query.toLowerCase())).slice(0, 4).map((c) => ({ label: c.name, sub: c.phone, href: "/dashboard/clientes" })),
    ...s.services.filter((x) => x.name.toLowerCase().includes(query.toLowerCase())).slice(0, 3).map((x) => ({ label: x.name, sub: `${x.durationMin} min · ${x.priceEur} €`, href: "/dashboard/servicios" })),
    ...s.staff.filter((x) => x.name.toLowerCase().includes(query.toLowerCase())).slice(0, 3).map((x) => ({ label: x.name, sub: x.role ?? "", href: "/dashboard/empleados" })),
  ] : [];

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
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface/85 px-4 backdrop-blur-md sm:px-6">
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
          <Dropdown trigger={<span className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-zinc-100 hover:text-ink"><Bell size={18} />{pending > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-surface" />}</span>}>
            <div className="w-64 px-2.5 py-2">
              <p className="text-sm font-semibold">Notificaciones</p>
              <p className="mt-1 text-[13px] text-muted">{pending > 0 ? `Tienes ${pending} reserva(s) pendiente(s) de confirmar.` : "Sin novedades. Todo en orden."}</p>
              {pending > 0 && <Button variant="secondary" className="mt-2 w-full" onClick={() => router.push("/dashboard/reservas")}>Ver reservas</Button>}
            </div>
          </Dropdown>
          <Dropdown trigger={<span className="flex items-center gap-1 rounded-full p-0.5 transition hover:bg-zinc-100"><Avatar name={s.ownerName} size={30} /><ChevronDown size={14} className="text-muted" /></span>}>
            <div className="px-2.5 py-2"><p className="text-sm font-medium">{s.ownerName}</p><p className="text-xs text-muted">{s.demo ? "Cuenta demo" : s.user?.email}</p></div>
            <MenuItem onClick={() => router.push("/dashboard/configuracion")}><Settings size={15} /> Configuración</MenuItem>
            {!s.demo && <MenuItem danger onClick={() => s.logout()}><LogOut size={15} /> Cerrar sesión</MenuItem>}
          </Dropdown>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 md:pb-10">{children}</main>
      </div>

      {/* Bottom nav mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5">
          {[NAV[0], NAV[1], null, NAV[2], NAV[8]].map((n, i) => n === null ? (
            <button key="new" onClick={() => setNewOpen(true)} aria-label="Nueva reserva" className="flex cursor-pointer flex-col items-center py-1.5">
              <span className="-mt-4 flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white shadow-pop transition active:scale-95"><Plus size={20} /></span>
              <span className="mt-0.5 text-[10px] font-medium text-muted">Nueva</span>
            </button>
          ) : (
            <Link key={n.href} href={n.href} className={cx("flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition", pathname === n.href ? "text-accent" : "text-muted")}>
              <n.icon size={20} />{n.label}
            </Link>
          ))}
        </div>
        <div className="flex justify-center gap-1 overflow-x-auto px-2 pb-1.5">
          {[NAV[3], NAV[4], NAV[5], NAV[6], NAV[7]].map((n) => (
            <Link key={n.href} href={n.href} className={cx("whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition", pathname === n.href ? "bg-ink text-white" : "bg-zinc-100 text-ink-2")}>{n.label}</Link>
          ))}
        </div>
      </nav>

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
