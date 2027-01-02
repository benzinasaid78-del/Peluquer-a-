"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, CalendarCheck2, Euro, Search, ShieldCheck, TrendingUp, UserPlus } from "lucide-react";
import { Avatar, Badge, Button, Card, CardHeader, Input, Pagination, Select, tdCls, thCls } from "@/components/ui";
import { AreaChart, BarChart } from "@/components/charts";
import { Logo } from "@/components/shell";

/** Super Admin de la plataforma. Datos de demostración hasta conectar facturación real. */
const BUSINESSES = [
  { name: "Barbería Central", city: "Barbastro", plan: "Pro", status: "Activa", bookings: 412, mrr: 29, since: "ene 2027" },
  { name: "Peluquería Luna", city: "Huesca", plan: "Pro", status: "Activa", bookings: 356, mrr: 29, since: "dic 2026" },
  { name: "Estética Aura", city: "Lleida", plan: "Pro", status: "Activa", bookings: 289, mrr: 29, since: "dic 2026" },
  { name: "Nails by Sara", city: "Zaragoza", plan: "Básico", status: "Prueba", bookings: 98, mrr: 0, since: "ene 2027" },
  { name: "Barber Studio 9", city: "Barcelona", plan: "Pro", status: "Activa", bookings: 521, mrr: 29, since: "nov 2026" },
  { name: "Salón Miró", city: "Tarragona", plan: "Básico", status: "Pausada", bookings: 143, mrr: 0, since: "oct 2026" },
  { name: "Peluquería Mar", city: "Valencia", plan: "Pro", status: "Activa", bookings: 377, mrr: 29, since: "nov 2026" },
  { name: "Barbería del Puerto", city: "Alicante", plan: "Pro", status: "Activa", bookings: 264, mrr: 29, since: "dic 2026" },
];
const PAGE = 6;

export default function Admin() {
  const [q, setQ] = useState(""); const [status, setStatus] = useState("all"); const [page, setPage] = useState(1);
  const filtered = useMemo(() => BUSINESSES.filter((b) =>
    (!q || b.name.toLowerCase().includes(q.toLowerCase()) || b.city.toLowerCase().includes(q.toLowerCase())) &&
    (status === "all" || b.status === status)), [q, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const mrr = BUSINESSES.reduce((a, b) => a + b.mrr, 0);
  const stats = [
    { label: "Negocios totales", value: "128", delta: "+9 este mes", icon: Building2 },
    { label: "Suscripciones activas", value: "104", delta: "81% del total", icon: ShieldCheck },
    { label: "MRR", value: `${(mrr * 18).toLocaleString("es-ES")} €`, delta: "+14% mensual", icon: Euro },
    { label: "Reservas totales", value: "48.210", delta: "+2.340 esta semana", icon: CalendarCheck2 },
    { label: "Registros nuevos", value: "17", delta: "últimos 7 días", icon: UserPlus },
  ];
  const tone = (s: string) => s === "Activa" ? "teal" as const : s === "Prueba" ? "amber" as const : "zinc" as const;

  return (
    <main className="min-h-dvh bg-zinc-950 text-zinc-100">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <span className="flex items-center gap-3"><Logo dark /><Badge tone="violet">Super Admin</Badge><Badge tone="amber">Datos demo</Badge></span>
          <Link href="/dashboard"><Button variant="secondary" className="border-white/15 bg-white/5 text-white hover:bg-white/10">Ver panel de salón</Button></Link>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="anim-rise">
          <h1 className="text-2xl font-semibold tracking-tight">Plataforma PeluBenzi</h1>
          <p className="mt-0.5 text-sm text-zinc-400">Negocios, suscripciones e ingresos recurrentes. Cifras de demostración hasta conectar la facturación.</p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {stats.map((st) => (
            <div key={st.label} className="rounded-xl border border-white/10 bg-white/[.04] p-4 transition hover:bg-white/[.07]">
              <div className="flex items-center justify-between"><p className="text-[13px] font-medium text-zinc-400">{st.label}</p><st.icon size={16} className="text-teal-300" /></div>
              <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight">{st.value}</p>
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-teal-300"><TrendingUp size={13} /> {st.delta}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white p-1 text-ink xl:col-span-2">
            <CardHeader title="Ingresos recurrentes" sub="MRR últimos 12 meses (demo)" />
            <div className="px-4 pb-4"><AreaChart data={[420, 610, 780, 940, 1150, 1380, 1620, 1890, 2140, 2480, 2790, 3132]} labels={["Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic", "Ene"]} format={(v) => `${v.toLocaleString("es-ES")} €`} /></div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white p-1 text-ink">
            <CardHeader title="Registros por semana" sub="Negocios nuevos (demo)" />
            <div className="px-5 pb-5 pt-2"><BarChart data={[3, 5, 4, 7, 6, 9, 8, 12]} labels={["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"]} format={(v) => `${v} negocios`} /></div>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white text-ink">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
            <h3 className="mr-2 text-sm font-semibold">Negocios</h3>
            <span className="relative min-w-52 flex-1 sm:max-w-xs"><Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" /><Input className="pl-8" placeholder="Buscar negocio o ciudad…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></span>
            <Select className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="all">Todos los estados</option><option>Activa</option><option>Prueba</option><option>Pausada</option>
            </Select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead><tr className="border-b border-line bg-zinc-50/60">{["Negocio", "Ciudad", "Plan", "Estado", "Reservas", "MRR", "Cliente desde"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.name} className="border-b border-zinc-100 transition last:border-0 hover:bg-zinc-50">
                    <td className={tdCls}><span className="flex items-center gap-2.5"><Avatar name={b.name} size={30} /><span className="font-medium">{b.name}</span></span></td>
                    <td className={tdCls}>{b.city}</td><td className={tdCls}>{b.plan}</td>
                    <td className={tdCls}><Badge tone={tone(b.status)} dot>{b.status}</Badge></td>
                    <td className={`${tdCls} tabular-nums`}>{b.bookings}</td>
                    <td className={`${tdCls} font-medium tabular-nums`}>{b.mrr} €</td>
                    <td className={`${tdCls} capitalize text-muted`}>{b.since}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={pages} onPage={setPage} />
        </div>
        <p className="mt-4 text-xs text-zinc-500">Panel interno del propietario de la plataforma. Los importes se conectarán a la pasarela de pago en la siguiente fase.</p>
      </div>
    </main>
  );
}
