"use client";
import { useMemo, useState } from "react";
import { Award, Gift, Phone, Plus, QrCode, Repeat, Search, Stamp, UserPlus, Users } from "lucide-react";
import { eur, fmtDate, statusMeta, useStore } from "@/lib/store";
import { Avatar, Badge, Button, Card, Drawer, EmptyState, Field, Input, Modal, Pagination, Select, tdCls, thCls } from "@/components/ui";
import { PageHead } from "@/components/shell";
import { dateKey } from "@/lib/availability";
import type { Client } from "@/lib/types";
import { QrActions } from "@/components/qr";
import { cleanPhone } from "@/lib/loyalty";

const PAGE = 10;
export default function Clientes() {
  const s = useStore();
  const [q, setQ] = useState(""); const [filter, setFilter] = useState("all"); const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Client | null>(null);
  const [stampOpen, setStampOpen] = useState(false);
  const [stampForm, setStampForm] = useState({ name: "", phone: "" });
  const [cardToken, setCardToken] = useState("");

  const enriched = useMemo(() => s.clients.map((c) => {
    const mine = s.bookings.filter((b) => b.clientPhone === c.phone).sort((a, b) => a.startAt.localeCompare(b.startAt));
    const visits = mine.filter((b) => b.status === "done" || b.status === "confirmed").length;
    const spent = mine.filter((b) => b.status === "done" || b.status === "confirmed").reduce((a, b) => a + (b.priceEur ?? s.services.find((x) => x.id === b.serviceId)?.priceEur ?? 0), 0);
    return { ...c, mine, visits, spent, last: mine[mine.length - 1]?.startAt.slice(0, 10), first: mine[0]?.startAt.slice(0, 10), noShows: mine.filter((b) => b.status === "no_show").length };
  }), [s.clients, s.bookings, s.services]);

  const weekAgo = dateKey(new Date(Date.now() - 7 * 864e5));
  const newCount = enriched.filter((c) => c.first && c.first >= weekAgo).length;
  const returning = enriched.filter((c) => c.visits > 1).length;
  const filtered = enriched.filter((c) =>
    (!q || c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q)) &&
    (filter === "all" || (filter === "new" && c.first && c.first >= weekAgo) || (filter === "returning" && c.visits > 1))
  ).sort((a, b) => b.visits - a.visits);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const sel = selected ? enriched.find((c) => c.id === selected.id) : null;

  const stats = [
    { label: "Clientes totales", value: s.clients.length, icon: Users },
    { label: "Nuevos esta semana", value: newCount, icon: UserPlus },
    { label: "Clientes que repiten", value: returning, icon: Repeat },
  ];

  return (
    <div className="anim-rise">
      <PageHead title="Clientes" sub="Tu base de clientes y su fidelidad." action={<Button onClick={() => setStampOpen(true)}><Stamp size={16} /> Añadir sello</Button>} />
      <div className="mb-4 grid grid-cols-3 gap-3">
        {stats.map((st) => (
          <Card key={st.label} className="p-4"><div className="flex items-center justify-between"><p className="text-[13px] font-medium text-muted">{st.label}</p><span className="hidden h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent sm:flex"><st.icon size={16} /></span></div><p className="mt-2 text-[26px] font-semibold leading-none tracking-tight">{st.value}</p></Card>
        ))}
      </div>
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <span className="relative min-w-52 flex-1 sm:max-w-xs"><Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" /><Input className="pl-8" placeholder="Buscar por nombre o teléfono…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></span>
          <Select className="w-44" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
            <option value="all">Todos</option><option value="new">Nuevos</option><option value="returning">Que repiten</option>
          </Select>
        </div>
        {rows.length === 0 ? <EmptyState icon={<Users size={20} />} title="Sin clientes" sub="Los clientes aparecerán cuando reserven." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead><tr className="border-b border-line bg-zinc-50/60">{["Cliente", "Teléfono", "Última visita", "Visitas", "Gasto total", "Faltas", ""].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} onClick={() => setSelected(c)} className="cursor-pointer border-b border-zinc-100 transition last:border-0 hover:bg-zinc-50">
                    <td className={tdCls}><span className="flex items-center gap-2.5"><Avatar name={c.name} size={30} /><span className="font-medium">{c.name}</span>{c.visits > 3 && <Badge tone="teal"><Award size={11} /> Fiel</Badge>}</span></td>
                    <td className={tdCls}>{c.phone}</td>
                    <td className={`${tdCls} capitalize`}>{c.last ? fmtDate(c.last) : "—"}</td>
                    <td className={`${tdCls} tabular-nums`}>{c.visits}</td>
                    <td className={`${tdCls} font-medium tabular-nums`}>{eur(c.spent)}</td>
                    <td className={`${tdCls} tabular-nums`}>{c.noShows}</td>
                    <td className={`${tdCls} text-right`}><Button variant="ghost" className="px-2 py-1 text-[13px]">Ver ficha</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} onPage={setPage} />
      </Card>

      <Drawer open={!!sel} onClose={() => setSelected(null)} title="Ficha del cliente">
        {sel && (
          <div className="space-y-5">
            <div className="flex items-center gap-3"><Avatar name={sel.name} size={48} /><div><p className="font-semibold">{sel.name}</p><p className="flex items-center gap-1 text-sm text-muted"><Phone size={13} /> {sel.phone}</p></div></div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[["Visitas", sel.visits], ["Gasto total", eur(sel.spent)], ["Faltas", sel.noShows]].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-canvas p-3"><p className="text-lg font-semibold">{v}</p><p className="text-xs text-muted">{k}</p></div>
              ))}
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold">Historial de citas</h4>
              <ul className="space-y-1">
                {[...sel.mine].reverse().map((b) => (
                  <li key={b.id} className="flex items-center justify-between rounded-lg px-2 py-2 transition hover:bg-zinc-50">
                    <span><span className="block text-sm font-medium">{b.serviceName}</span><span className="block text-xs capitalize text-muted">{fmtDate(b.startAt.slice(0, 10))} · {b.startAt.slice(11, 16)}</span></span>
                    <Badge tone={statusMeta[b.status].tone}>{statusMeta[b.status].label}</Badge>
                  </li>
                ))}
                {sel.mine.length === 0 && <p className="text-sm text-muted">Sin citas todavía.</p>}
              </ul>
            </div>
            {(() => { const card = s.loyalty.find((l) => cleanPhone(l.phone ?? "") === cleanPhone(sel.phone)); const goal = s.shop?.loyaltyStampsForReward || 10; return (
              <div className="space-y-3">
                <p className="text-sm">Tarjeta de fidelidad: <b>{card?.stamps ?? 0}/{goal} sellos</b>{(card?.stamps ?? 0) >= goal && <span className="ml-2 font-medium text-accent">¡Recompensa conseguida!</span>}</p>
                <Button className="w-full" onClick={async () => { const r = await s.addStamp(sel.name, sel.phone); if (r.duplicate) { if (window.confirm(r.message)) s.toast((await s.addStamp(sel.name, sel.phone, true)).message); } else s.toast(r.message); }}><Stamp size={16} /> Añadir sello de fidelidad</Button>
                <Button variant="secondary" className="w-full" onClick={async () => s.toast(await s.redeemReward(sel.name, sel.phone))}><Gift size={16} /> Canjear recompensa</Button>
                <Button variant="ghost" className="w-full" onClick={async () => setCardToken(await s.cardTokenFor(sel.name, sel.phone))}><QrCode size={16} /> Mostrar tarjeta QR del cliente</Button>
                {cardToken && cardToken !== "demo" && <QrActions value={`${window.location.origin}/card/${cardToken}`} title={`Tarjeta de ${sel.name}`} subtitle={s.shop?.name} />}
              </div> ); })()}
          </div>
        )}
      </Drawer>

      <Modal open={stampOpen} onClose={() => setStampOpen(false)} title="Tarjeta de fidelidad" sub={`${s.shop?.loyaltyStampsForReward} sellos = ${s.shop?.loyaltyReward}`}>
        <div className="space-y-3">
          <Field label="Nombre"><Input placeholder="Nombre del cliente" value={stampForm.name} onChange={(e) => setStampForm({ ...stampForm, name: e.target.value })} /></Field>
          <Field label="Teléfono"><Input placeholder="600 000 000" value={stampForm.phone} onChange={(e) => setStampForm({ ...stampForm, phone: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-1"><Button variant="secondary" onClick={() => setStampOpen(false)}>Cancelar</Button>
            <Button disabled={stampForm.phone.trim().length < 6} onClick={async () => { s.toast((await s.addStamp(stampForm.name, stampForm.phone)).message); setStampOpen(false); setStampForm({ name: "", phone: "" }); }}><Plus size={16} /> Añadir sello</Button></div>
        </div>
      </Modal>
    </div>
  );
}
