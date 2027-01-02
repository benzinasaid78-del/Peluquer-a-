"use client";
import { useState } from "react";
import { CalendarDays, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { eur, fmtDate, statusMeta, useStore } from "@/lib/store";
import { Avatar, Badge, Button, Card, CardHeader, ConfirmDialog, Drawer, EmptyState, Field, Input, Modal, Select, Toggle, cx } from "@/components/ui";
import { PageHead } from "@/components/shell";
import { dateKey } from "@/lib/availability";
import type { Staff } from "@/lib/types";

const ROLES = ["Barbero senior", "Barbero", "Peluquera", "Peluquero", "Esteticista", "Manicurista", "Recepción"];
const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export default function Empleados() {
  const s = useStore();
  const [editing, setEditing] = useState<Partial<Staff> | null>(null);
  const [deleting, setDeleting] = useState<Staff | null>(null);
  const [selected, setSelected] = useState<Staff | null>(null);
  const today = dateKey(new Date());
  const mine = (id: string) => s.bookings.filter((b) => b.staffId === id && b.status !== "cancelled");
  const income = (id: string) => mine(id).filter((b) => b.status === "done" || b.status === "confirmed").reduce((a, b) => a + (b.priceEur ?? s.services.find((x) => x.id === b.serviceId)?.priceEur ?? 0), 0);
  const sel = selected ? s.staff.find((x) => x.id === selected.id) : null;

  return (
    <div className="anim-rise">
      <PageHead title="Empleados" sub="Tu equipo y su agenda." action={<Button onClick={() => setEditing({ name: "", role: "Barbero", active: true, serviceIds: [] })}><Plus size={16} /> Nuevo empleado</Button>} />
      {s.staff.length === 0 ? (
        <Card><EmptyState icon={<UserRound size={20} />} title="Sin empleados" sub="Añade a tu equipo para asignar citas." action={<Button onClick={() => setEditing({ name: "", role: "Barbero", active: true })}>Añadir empleado</Button>} /></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {s.staff.map((person) => {
            const todayCount = mine(person.id).filter((b) => b.startAt.startsWith(today)).length;
            return (
              <Card key={person.id} className="p-5 transition hover:shadow-pop">
                <div className="flex items-start justify-between"><Avatar name={person.name} size={48} /><Badge tone={person.active ? "teal" : "zinc"} dot>{person.active ? "Trabajando" : "Inactivo"}</Badge></div>
                <h3 className="mt-3 font-semibold tracking-tight">{person.name}</h3>
                <p className="text-[13px] text-muted">{person.role ?? "Profesional"}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {(person.serviceIds?.length ? s.services.filter((x) => person.serviceIds!.includes(x.id)) : s.services.slice(0, 3)).slice(0, 3).map((x) => <Badge key={x.id}>{x.name}</Badge>)}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3.5 text-center">
                  <div><p className="font-semibold">{todayCount}</p><p className="text-xs text-muted">Citas hoy</p></div>
                  <div><p className="font-semibold">{mine(person.id).length}</p><p className="text-xs text-muted">Citas totales</p></div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setSelected(person)}>Ver ficha</Button>
                  <Button variant="ghost" aria-label="Editar" onClick={() => setEditing(person)}><Pencil size={16} /></Button>
                  <Button variant="ghost" aria-label="Eliminar" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(person)}><Trash2 size={16} /></Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Drawer open={!!sel} onClose={() => setSelected(null)} title="Ficha del empleado">
        {sel && (
          <div className="space-y-5">
            <div className="flex items-center gap-3"><Avatar name={sel.name} size={48} /><div><p className="font-semibold">{sel.name}</p><p className="text-sm text-muted">{sel.role ?? "Profesional"} · {sel.active ? "Trabajando" : "Inactivo"}</p></div></div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[["Citas", mine(sel.id).length], ["Ingresos", eur(income(sel.id))], ["Hoy", mine(sel.id).filter((b) => b.startAt.startsWith(today)).length]].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-canvas p-3"><p className="text-lg font-semibold">{v}</p><p className="text-xs text-muted">{k}</p></div>
              ))}
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold">Servicios asignados</h4>
              <div className="flex flex-wrap gap-1.5">{(sel.serviceIds?.length ? s.services.filter((x) => sel.serviceIds!.includes(x.id)) : s.services).map((x) => <Badge key={x.id} tone="teal">{x.name}</Badge>)}</div>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold">Horario semanal</h4>
              <ul className="space-y-1 text-sm">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => { const day = s.days.find((x) => x.day === d); return (
                  <li key={d} className={cx("flex justify-between rounded-lg px-2 py-1.5", d === new Date().getDay() && "bg-accent-soft font-medium")}>
                    <span>{DAY_NAMES[d]}</span><span className="text-muted">{day?.closed ? "Cerrado" : `${day?.open} — ${day?.close}`}</span>
                  </li>); })}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><CalendarDays size={15} /> Próximas citas</h4>
              <ul className="space-y-1">
                {mine(sel.id).filter((b) => b.startAt.slice(0, 10) >= today).slice(0, 6).map((b) => (
                  <li key={b.id} className="flex items-center justify-between rounded-lg px-2 py-2 transition hover:bg-zinc-50">
                    <span><span className="block text-sm font-medium">{b.clientName}</span><span className="block text-xs capitalize text-muted">{fmtDate(b.startAt.slice(0, 10))} · {b.startAt.slice(11, 16)} · {b.serviceName}</span></span>
                    <Badge tone={statusMeta[b.status].tone}>{statusMeta[b.status].label}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Editar empleado" : "Nuevo empleado"}>
        {editing && (
          <div className="space-y-3">
            <Field label="Nombre"><Input placeholder="Carlos Ruiz" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Puesto"><Select value={editing.role ?? "Barbero"} onChange={(e) => setEditing({ ...editing, role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Servicios que realiza">
              <div className="flex flex-wrap gap-1.5">
                {s.services.map((svc) => {
                  const on = editing.serviceIds?.includes(svc.id);
                  return <button key={svc.id} onClick={() => setEditing({ ...editing, serviceIds: on ? editing.serviceIds!.filter((x) => x !== svc.id) : [...(editing.serviceIds ?? []), svc.id] })}
                    className={cx("cursor-pointer rounded-full border px-2.5 py-1 text-[13px] font-medium transition", on ? "border-accent bg-accent-soft text-teal-900" : "border-line text-muted hover:bg-zinc-50")}>{svc.name}</button>;
                })}
              </div>
            </Field>
            <Field label="Estado"><span className="flex h-[38px] items-center gap-2.5"><Toggle checked={editing.active ?? true} onChange={(v) => setEditing({ ...editing, active: v })} label="Activo" /><span className="text-sm text-muted">{editing.active ? "Acepta reservas" : "No acepta reservas"}</span></span></Field>
            <div className="flex justify-end gap-2 pt-1"><Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button disabled={!editing.name?.trim()} onClick={async () => { await s.saveStaff(editing as Partial<Staff> & { name: string }); setEditing(null); }}>Guardar empleado</Button></div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Eliminar empleado" text={`«${deleting?.name}» dejará de aparecer en tu equipo. Sus citas pasadas se conservan.`} confirmLabel="Eliminar"
        onCancel={() => setDeleting(null)} onConfirm={async () => { if (deleting) await s.deleteStaff(deleting.id); setDeleting(null); }} />
      <Card className="mt-4 hidden"><CardHeader title="" /></Card>
    </div>
  );
}
