"use client";
import { useMemo, useState } from "react";
import { CalendarRange, Check, MoreHorizontal, Plus, Search, X } from "lucide-react";
import { eur, fmtDate, statusMeta, useStore } from "@/lib/store";
import { Avatar, Badge, Button, Card, Dropdown, EmptyState, Input, MenuItem, Pagination, Select, tdCls, thCls } from "@/components/ui";
import { NewBookingModal, PageHead } from "@/components/shell";
import type { Booking, BookingStatus } from "@/lib/types";

const PAGE = 10;
/** Milliseconds of when the booking was requested (Firestore Timestamp, ISO string or number); null for legacy bookings. */
function createdMs(b: Booking): number | null {
  const c = b.createdAt as { toMillis?: () => number; seconds?: number; nanoseconds?: number } | string | number | null | undefined;
  if (c == null) return null;
  if (typeof c === "number") return Number.isFinite(c) ? c : null;
  if (typeof c === "string") { const t = Date.parse(c); return Number.isNaN(t) ? null : t; }
  if (typeof c.toMillis === "function") return c.toMillis();
  if (typeof c.seconds === "number") return c.seconds * 1000 + Math.floor((c.nanoseconds ?? 0) / 1e6);
  return null;
}
/** Newest request first; legacy bookings without createdAt go after, by appointment date. */
function byRequest(a: Booking, b: Booking) {
  const ca = createdMs(a), cb = createdMs(b);
  if (ca != null && cb != null && ca !== cb) return cb - ca;
  if (ca != null && cb == null) return -1;
  if (ca == null && cb != null) return 1;
  return b.startAt.localeCompare(a.startAt) || b.endAt.localeCompare(a.endAt) || a.clientName.localeCompare(b.clientName);
}
const reservaFmt = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
export default function Reservas() {
  const s = useStore();
  const [q, setQ] = useState(""); const [date, setDate] = useState("");
  const [staffId, setStaffId] = useState("all"); const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1); const [newOpen, setNewOpen] = useState(false);
  const staffName = (id: string) => s.staff.find((x) => x.id === id)?.name ?? "—";
  const price = (b: Booking) => b.priceEur ?? s.services.find((x) => x.id === b.serviceId)?.priceEur ?? 0;
  // Newest request first (by when the booking was made, not the appointment), also after search/filters.
  const filtered = useMemo(() => s.bookings.filter((b) =>
    (!q || b.clientName.toLowerCase().includes(q.toLowerCase()) || b.clientPhone.includes(q) || b.serviceName.toLowerCase().includes(q.toLowerCase())) &&
    (!date || b.startAt.startsWith(date)) && (staffId === "all" || b.staffId === staffId) && (status === "all" || b.status === status)
  ).sort(byRequest), [s.bookings, q, date, staffId, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const act = (b: Booking, st: BookingStatus) => s.setBookingStatus(b, st);
  const when = (b: Booking) => `${fmtDate(b.startAt.slice(0, 10))} · ${b.startAt.slice(11, 16)}`;
  const reserva = (b: Booking) => { const t = createdMs(b); return t == null ? null : reservaFmt.format(new Date(t)).replace(",", " ·"); };
  const actions = (b: Booking) => (
    <Dropdown trigger={<span className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-zinc-100 hover:text-ink"><MoreHorizontal size={17} /></span>}>
      {b.status === "pending" && <MenuItem onClick={() => act(b, "confirmed")}><Check size={15} /> Confirmar</MenuItem>}
      {b.status !== "done" && b.status !== "cancelled" && <MenuItem onClick={() => act(b, "done")}><Check size={15} /> Marcar completada</MenuItem>}
      {b.status !== "no_show" && b.status !== "cancelled" && <MenuItem onClick={() => act(b, "no_show")}>No se presentó</MenuItem>}
      {b.status !== "cancelled" && <MenuItem danger onClick={() => act(b, "cancelled")}><X size={15} /> Cancelar reserva</MenuItem>}
    </Dropdown>
  );

  return (
    <div className="anim-rise">
      <PageHead title="Reservas" sub={`${filtered.length} en total · reservas más recientes primero`} action={<Button onClick={() => setNewOpen(true)}><Plus size={16} /> Nueva reserva</Button>} />
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <span className="relative min-w-52 flex-1 sm:max-w-xs"><Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" /><Input className="pl-8" placeholder="Buscar cliente, teléfono o servicio…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></span>
          <Input type="date" className="w-44" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
          <Select className="w-44" value={staffId} onChange={(e) => { setStaffId(e.target.value); setPage(1); }}><option value="all">Todos los empleados</option>{s.staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
          <Select className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="all">Todos los estados</option><option value="pending">Pendiente</option><option value="confirmed">Confirmada</option><option value="done">Completada</option><option value="cancelled">Cancelada</option><option value="no_show">No vino</option>
          </Select>
          {(q || date || staffId !== "all" || status !== "all") && <Button variant="ghost" onClick={() => { setQ(""); setDate(""); setStaffId("all"); setStatus("all"); }}><X size={15} /> Limpiar</Button>}
        </div>
        {rows.length === 0 ? <EmptyState icon={<CalendarRange size={20} />} title="Sin reservas" sub="Ninguna reserva coincide con los filtros." /> : (
          <>
            {/* Mobile: one card per booking, date + time always visible (no sideways table). */}
            <ul className="divide-y divide-zinc-100 sm:hidden">
              {rows.map((b) => (
                <li key={b.id} className="flex items-start gap-3 px-4 py-3">
                  <Avatar name={b.clientName} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="font-medium">{b.clientName}</span>
                      <span className="text-sm font-semibold capitalize tabular-nums">{when(b)}</span>
                    </p>
                    <p className="truncate text-[13px] text-muted">{b.serviceName} · {staffName(b.staffId)} · {eur(price(b))}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted"><span>{b.clientPhone}</span><Badge tone={statusMeta[b.status].tone} dot>{statusMeta[b.status].label}</Badge></p>
                    {reserva(b) && <p className="mt-0.5 text-xs capitalize text-zinc-400">Reserva: {reserva(b)}</p>}
                  </div>
                  <span className="shrink-0">{actions(b)}</span>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[820px] border-collapse">
                <thead><tr className="border-b border-line bg-zinc-50/60">{["Cliente", "Servicio", "Empleado", "Fecha", "Hora", "Precio", "Estado", ""].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map((b) => (
                    <tr key={b.id} className="border-b border-zinc-100 transition last:border-0 hover:bg-zinc-50">
                      <td className={tdCls}><span className="flex items-center gap-2.5"><Avatar name={b.clientName} size={30} /><span><span className="block font-medium">{b.clientName}</span><span className="block text-xs text-muted">{b.clientPhone}</span></span></span></td>
                      <td className={tdCls}>{b.serviceName}</td>
                      <td className={tdCls}>{staffName(b.staffId)}</td>
                      <td className={`${tdCls} capitalize`}>{fmtDate(b.startAt.slice(0, 10))}{reserva(b) && <span className="block text-xs normal-case text-zinc-400">Reserva: {reserva(b)}</span>}</td>
                      <td className={`${tdCls} tabular-nums`}>{b.startAt.slice(11, 16)}</td>
                      <td className={`${tdCls} font-medium tabular-nums`}>{eur(price(b))}</td>
                      <td className={tdCls}><Badge tone={statusMeta[b.status].tone} dot>{statusMeta[b.status].label}</Badge></td>
                      <td className={`${tdCls} text-right`}>{actions(b)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <Pagination page={page} pages={pages} onPage={setPage} />
      </Card>
      <NewBookingModal open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
