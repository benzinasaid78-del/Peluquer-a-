"use client";
import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Phone, Plus } from "lucide-react";
import { eur, fmtDate, statusMeta, useStore } from "@/lib/store";
import { Avatar, Badge, Button, Card, Drawer, EmptyState, IconButton, Select, Tabs, cx } from "@/components/ui";
import { NewBookingModal, PageHead } from "@/components/shell";
import { dateKey } from "@/lib/availability";
import type { Booking } from "@/lib/types";

const COLORS = ["bg-teal-50 border-teal-600/30 text-teal-900", "bg-blue-50 border-blue-600/30 text-blue-900", "bg-violet-50 border-violet-600/30 text-violet-900", "bg-amber-50 border-amber-600/30 text-amber-900"];
const HOURS = Array.from({ length: 12 }, (_, i) => 9 + i);

export default function Calendario() {
  const s = useStore();
  const [view, setView] = useState<"dia" | "semana" | "mes">("semana");
  const [anchor, setAnchor] = useState(dateKey(new Date()));
  const [staffId, setStaffId] = useState("all");
  const [serviceId, setServiceId] = useState("all");
  const [selected, setSelected] = useState<Booking | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const days = useMemo(() => {
    const base = new Date(anchor + "T12:00:00");
    if (view === "dia") return [anchor];
    if (view === "semana") {
      const monday = new Date(base); monday.setDate(base.getDate() - ((base.getDay() + 6) % 7));
      return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return dateKey(d); });
    }
    const first = new Date(base.getFullYear(), base.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return dateKey(d); });
  }, [anchor, view]);

  const filtered = s.bookings.filter((b) => b.status !== "cancelled" && (staffId === "all" || b.staffId === staffId) && (serviceId === "all" || b.serviceId === serviceId));
  const colorOf = (id: string) => COLORS[Math.max(s.staff.findIndex((x) => x.id === id), 0) % COLORS.length];
  const staffName = (id: string) => s.staff.find((x) => x.id === id)?.name ?? "—";
  const price = (b: Booking) => b.priceEur ?? s.services.find((x) => x.id === b.serviceId)?.priceEur ?? 0;
  function move(dir: number) {
    const d = new Date(anchor + "T12:00:00");
    if (view === "dia") d.setDate(d.getDate() + dir);
    else if (view === "semana") d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir);
    setAnchor(dateKey(d));
  }
  const title = view === "mes"
    ? new Date(anchor + "T12:00:00").toLocaleDateString("es-ES", { month: "long", year: "numeric" })
    : view === "dia" ? fmtDate(anchor) : `${fmtDate(days[0])} — ${fmtDate(days[6])}`;

  const block = (b: Booking, compact = false) => (
    <button key={b.id} onClick={() => setSelected(b)} className={cx("block w-full cursor-pointer rounded-lg border px-2 py-1.5 text-left transition hover:shadow-card", colorOf(b.staffId))}>
      <span className="block truncate text-xs font-semibold">{b.startAt.slice(11, 16)} · {b.clientName}</span>
      {!compact && <span className="block truncate text-[11px] opacity-75">{b.serviceName} · {staffName(b.staffId)}</span>}
    </button>
  );

  return (
    <div className="anim-rise">
      <PageHead title="Calendario" sub="Todas las citas de tu equipo en un vistazo." action={<Button onClick={() => setNewOpen(true)}><Plus size={16} /> Nueva reserva</Button>} />
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <div className="flex items-center gap-1">
            <IconButton label="Anterior" onClick={() => move(-1)}><ChevronLeft size={18} /></IconButton>
            <Button variant="secondary" className="py-1.5" onClick={() => setAnchor(dateKey(new Date()))}>Hoy</Button>
            <IconButton label="Siguiente" onClick={() => move(1)}><ChevronRight size={18} /></IconButton>
          </div>
          <p className="min-w-36 text-sm font-semibold capitalize">{title}</p>
          <div className="flex-1" />
          <Select aria-label="Empleado" className="w-40 py-1.5" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
            <option value="all">Todos los empleados</option>{s.staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
          <Select aria-label="Servicio" className="w-40 py-1.5" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            <option value="all">Todos los servicios</option>{s.services.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
          <Tabs tabs={[{ id: "dia", label: "Día" }, { id: "semana", label: "Semana" }, { id: "mes", label: "Mes" }]} value={view} onChange={setView} />
        </div>

        {view === "mes" ? (
          <div className="overflow-x-auto">
            <div className="grid min-w-[720px] grid-cols-7">
              {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="border-b border-line px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted">{d}</div>)}
              {days.map((day) => {
                const list = filtered.filter((b) => b.startAt.startsWith(day));
                const inMonth = day.slice(0, 7) === anchor.slice(0, 7);
                return (
                  <div key={day} className={cx("min-h-24 space-y-1 border-b border-r border-line p-1.5 [&:nth-child(7n)]:border-r-0", !inMonth && "bg-zinc-50/60")}>
                    <button onClick={() => { setAnchor(day); setView("dia"); }} className={cx("flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-xs font-medium transition hover:bg-zinc-100", day === dateKey(new Date()) ? "bg-accent font-semibold text-white hover:bg-accent" : inMonth ? "text-ink" : "text-zinc-400")}>{Number(day.slice(8))}</button>
                    {list.slice(0, 3).map((b) => block(b, true))}
                    {list.length > 3 && <p className="px-1 text-[11px] text-muted">+{list.length - 3} más</p>}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div style={{ minWidth: view === "semana" ? 820 : 480 }}>
              <div className="grid border-b border-line" style={{ gridTemplateColumns: `52px repeat(${days.length}, 1fr)` }}>
                <span />
                {days.map((day) => (
                  <button key={day} onClick={() => { setAnchor(day); setView("dia"); }} className="cursor-pointer px-2 py-2.5 text-center transition hover:bg-zinc-50">
                    <span className="block text-[11px] font-medium uppercase tracking-wide text-muted">{new Date(day + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "")}</span>
                    <span className={cx("mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold", day === dateKey(new Date()) && "bg-accent text-white")}>{Number(day.slice(8))}</span>
                  </button>
                ))}
              </div>
              <div className="relative grid" style={{ gridTemplateColumns: `52px repeat(${days.length}, 1fr)` }}>
                <div>{HOURS.map((h) => <div key={h} className="h-14 pr-2 pt-1 text-right text-[11px] tabular-nums text-zinc-400">{h}:00</div>)}</div>
                {days.map((day) => (
                  <div key={day} className={cx("relative border-l border-line", day === dateKey(new Date()) && "bg-accent-soft/40")}>
                    {HOURS.map((h) => <div key={h} className="h-14 border-b border-zinc-100" />)}
                    {filtered.filter((b) => b.startAt.startsWith(day)).map((b) => {
                      const start = Number(b.startAt.slice(11, 13)) * 60 + Number(b.startAt.slice(14, 16));
                      const end = Number(b.endAt.slice(11, 13)) * 60 + Number(b.endAt.slice(14, 16));
                      return (
                        <div key={b.id} className="absolute inset-x-1" style={{ top: `${((start - 540) / 60) * 56 + 2}px`, height: `${Math.max(((end - start) / 60) * 56 - 4, 30)}px` }}>
                          <button onClick={() => setSelected(b)} className={cx("h-full w-full cursor-pointer overflow-hidden rounded-lg border px-2 py-1 text-left transition hover:shadow-pop", colorOf(b.staffId))}>
                            <span className="block truncate text-xs font-semibold">{b.startAt.slice(11, 16)} {b.clientName}</span>
                            <span className="block truncate text-[11px] opacity-75">{b.serviceName}</span>
                            {view === "dia" && <span className="block truncate text-[11px] opacity-75">{staffName(b.staffId)} · {statusMeta[b.status].label}</span>}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              {filtered.filter((b) => days.includes(b.startAt.slice(0, 10))).length === 0 && <EmptyState icon={<CalendarDays size={20} />} title="Sin citas en este periodo" sub="Prueba con otro filtro o crea una reserva nueva." />}
            </div>
          </div>
        )}
      </Card>

      <Drawer open={!!selected} onClose={() => setSelected(null)} title="Detalle de la cita">
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-3"><Avatar name={selected.clientName} size={44} /><div><p className="font-semibold">{selected.clientName}</p><p className="flex items-center gap-1 text-sm text-muted"><Phone size={13} /> {selected.clientPhone}</p></div></div>
            <dl className="space-y-2.5 text-sm">
              {[["Servicio", selected.serviceName], ["Empleado", staffName(selected.staffId)], ["Fecha", fmtDate(selected.startAt.slice(0, 10))], ["Hora", `${selected.startAt.slice(11, 16)} — ${selected.endAt.slice(11, 16)}`], ["Precio", eur(price(selected))], ["Origen", selected.source === "public" ? "Página pública" : "Manual"]].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-zinc-100 pb-2.5"><dt className="text-muted">{k}</dt><dd className="font-medium capitalize">{v}</dd></div>
              ))}
              <div className="flex items-center justify-between"><dt className="text-muted">Estado</dt><Badge tone={statusMeta[selected.status].tone} dot>{statusMeta[selected.status].label}</Badge></div>
            </dl>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={async () => { await s.setBookingStatus(selected, "done"); setSelected(null); }}>Completada</Button>
              <Button variant="secondary" onClick={async () => { await s.setBookingStatus(selected, "no_show"); setSelected(null); }}>No vino</Button>
              <Button variant="secondary" className="col-span-2 text-red-600 hover:bg-red-50" onClick={async () => { await s.setBookingStatus(selected, "cancelled"); setSelected(null); }}>Cancelar cita</Button>
            </div>
          </div>
        )}
      </Drawer>
      <NewBookingModal open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
