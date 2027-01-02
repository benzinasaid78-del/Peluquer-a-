"use client";
import { useState } from "react";
import { Clock3, MoreHorizontal, Pencil, Plus, Scissors, Trash2 } from "lucide-react";
import { eur, useStore } from "@/lib/store";
import { Avatar, Badge, Button, Card, ConfirmDialog, Dropdown, EmptyState, Field, Input, MenuItem, Modal, Select, Toggle } from "@/components/ui";
import { PageHead } from "@/components/shell";
import type { Service } from "@/lib/types";

const CATEGORIES = ["Peluquería", "Barbería", "Color", "Estética", "Uñas", "General"];
export default function Servicios() {
  const s = useStore();
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [deleting, setDeleting] = useState<Service | null>(null);
  const staffFor = (svc: Service) => s.staff.filter((x) => x.serviceIds?.includes(svc.id));
  const bookingsFor = (id: string) => s.bookings.filter((b) => b.serviceId === id && b.status !== "cancelled").length;

  return (
    <div className="anim-rise">
      <PageHead title="Servicios" sub="El catálogo que ven tus clientes al reservar." action={<Button onClick={() => setEditing({ name: "", durationMin: 30, priceEur: 15, category: "Peluquería", active: true })}><Plus size={16} /> Nuevo servicio</Button>} />
      {s.services.length === 0 ? (
        <Card><EmptyState icon={<Scissors size={20} />} title="Sin servicios" sub="Crea tu primer servicio para empezar a recibir reservas." action={<Button onClick={() => setEditing({ name: "", durationMin: 30, priceEur: 15, category: "Peluquería", active: true })}>Crear servicio</Button>} /></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {s.services.map((svc) => (
            <Card key={svc.id} className="group p-5 transition hover:shadow-pop">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent"><Scissors size={18} /></span>
                <span className="flex items-center gap-1">
                  <Badge tone={svc.active ? "teal" : "zinc"} dot>{svc.active ? "Activo" : "Inactivo"}</Badge>
                  <Dropdown trigger={<span className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-zinc-100 hover:text-ink"><MoreHorizontal size={17} /></span>}>
                    <MenuItem onClick={() => setEditing(svc)}><Pencil size={15} /> Editar</MenuItem>
                    <MenuItem danger onClick={() => setDeleting(svc)}><Trash2 size={15} /> Eliminar</MenuItem>
                  </Dropdown>
                </span>
              </div>
              <h3 className="mt-3 font-semibold tracking-tight">{svc.name}</h3>
              <p className="mt-0.5 text-[13px] text-muted">{svc.category ?? "General"} · {bookingsFor(svc.id)} reservas</p>
              <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3.5">
                <span className="flex items-center gap-1.5 text-sm text-muted"><Clock3 size={15} /> {svc.durationMin} min</span>
                <span className="text-lg font-semibold tracking-tight">{eur(svc.priceEur)}</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="flex -space-x-1.5">{staffFor(svc).map((x) => <span key={x.id} className="rounded-full ring-2 ring-surface"><Avatar name={x.name} size={24} /></span>)}</span>
                <span className="text-xs text-muted">{staffFor(svc).length ? staffFor(svc).map((x) => x.name.split(" ")[0]).join(", ") : "Todo el equipo"}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Editar servicio" : "Nuevo servicio"} sub="Así aparecerá en tu página de reservas.">
        {editing && (
          <div className="space-y-3">
            <Field label="Nombre"><Input placeholder="Corte de pelo" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Categoría"><Select value={editing.category ?? "General"} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Duración (min)"><Input type="number" min={5} step={5} value={editing.durationMin ?? 30} onChange={(e) => setEditing({ ...editing, durationMin: Number(e.target.value) })} /></Field>
              <Field label="Precio (€)"><Input type="number" min={0} step={1} value={editing.priceEur ?? 0} onChange={(e) => setEditing({ ...editing, priceEur: Number(e.target.value) })} /></Field>
              <Field label="Visible al reservar"><span className="flex h-[38px] items-center gap-2.5"><Toggle checked={editing.active ?? true} onChange={(v) => setEditing({ ...editing, active: v })} label="Activo" /><span className="text-sm text-muted">{editing.active ? "Activo" : "Oculto"}</span></span></Field>
            </div>
            <div className="flex justify-end gap-2 pt-1"><Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button disabled={!editing.name?.trim()} onClick={async () => { await s.saveService(editing as Partial<Service> & { name: string }); setEditing(null); }}>Guardar servicio</Button></div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Eliminar servicio" text={`«${deleting?.name}» dejará de aparecer en tu página de reservas. Las citas existentes no se borran.`} confirmLabel="Eliminar"
        onCancel={() => setDeleting(null)} onConfirm={async () => { if (deleting) await s.deleteService(deleting.id); setDeleting(null); }} />
    </div>
  );
}
