"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CalendarCheck2, Clock3, Euro, Hourglass, Plus, Sparkles, UserPlus } from "lucide-react";
import { eur, fmtDate, statusMeta, useStore } from "@/lib/store";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, cx } from "@/components/ui";
import { AreaChart, BarChart } from "@/components/charts";
import { NewBookingModal } from "@/components/shell";
import { dateKey } from "@/lib/availability";
import type { Booking } from "@/lib/types";

function price(b: Booking, services: { id: string; priceEur: number }[]) {
  return b.priceEur ?? services.find((s) => s.id === b.serviceId)?.priceEur ?? 0;
}

export default function Inicio() {
  const s = useStore();
  const [newOpen, setNewOpen] = useState(false);
  const today = dateKey(new Date());
  const active = s.bookings.filter((b) => b.status !== "cancelled");
  const todayBk = active.filter((b) => b.startAt.startsWith(today)).sort((a, b) => a.startAt.localeCompare(b.startAt));
  const income = todayBk.filter((b) => b.status === "confirmed" || b.status === "done" || b.status === "pending").reduce((a, b) => a + price(b, s.services), 0);
  const pending = s.bookings.filter((b) => b.status === "pending").length;
  const firstSeen = new Map<string, string>();
  for (const b of active) if (!firstSeen.has(b.clientPhone) || b.startAt < firstSeen.get(b.clientPhone)!) firstSeen.set(b.clientPhone, b.startAt);
  const newClients = [...firstSeen.values()].filter((d) => d >= dateKey(new Date(Date.now() - 7 * 864e5))).length;

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = dateKey(d);
    const day = active.filter((b) => b.startAt.startsWith(key));
    return { label: d.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", ""), income: day.reduce((a, b) => a + price(b, s.services), 0), count: day.length };
  });
  const upcoming = active.filter((b) => b.startAt.slice(0, 10) > today).slice(0, 5);
  const recent = [...active].sort((a, b) => b.startAt.localeCompare(a.startAt)).slice(0, 5);
  const hour = new Date().getHours();
  const greeting = hour < 13 ? "Buenos días" : hour < 21 ? "Buenas tardes" : "Buenas noches";
  const staffName = (id: string) => s.staff.find((x) => x.id === id)?.name ?? "—";

  const stats = [
    { label: "Reservas de hoy", value: String(todayBk.length), delta: "+12%", up: true, icon: CalendarCheck2 },
    { label: "Ingresos de hoy", value: eur(income), delta: "+8%", up: true, icon: Euro },
    { label: "Clientes nuevos", value: String(newClients), delta: "esta semana", up: true, icon: UserPlus },
    { label: "Reservas pendientes", value: String(pending), delta: pending ? "por confirmar" : "todo confirmado", up: pending === 0, icon: Hourglass },
  ];

  return (
    <div className="anim-rise">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight sm:text-2xl">{greeting}, {s.ownerName}</h1>
          <p className="mt-0.5 text-sm capitalize text-muted">{new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} · {s.shop?.name}</p>
        </div>
        <Button onClick={() => setNewOpen(true)}><Plus size={16} /> Nueva reserva</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((st) => (
          <Card key={st.label} className="p-4 transition hover:shadow-pop">
            <div className="flex items-center justify-between"><p className="text-[13px] font-medium text-muted">{st.label}</p><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent"><st.icon size={16} /></span></div>
            <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight">{st.value}</p>
            <p className={cx("mt-2 flex items-center gap-1 text-xs font-medium", st.up ? "text-teal-700" : "text-amber-700")}>{st.up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{st.delta}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Agenda de hoy" sub={`${todayBk.length} citas programadas`} action={<Link href="/dashboard/calendario"><Button variant="ghost" className="px-2 py-1 text-[13px]">Ver calendario</Button></Link>} />
          {todayBk.length === 0 ? <EmptyState icon={<Clock3 size={20} />} title="Sin citas hoy" sub="Comparte tu enlace de reservas para llenar la agenda." action={<Link href={`/book/${s.shop?.slug}`}><Button variant="secondary">Ver página pública</Button></Link>} /> : (
            <ul className="divide-y divide-line">
              {todayBk.map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-zinc-50">
                  <span className="w-12 shrink-0 text-sm font-semibold tabular-nums">{b.startAt.slice(11, 16)}</span>
                  <span className="h-9 w-1 rounded-full bg-accent/70" />
                  <Avatar name={b.clientName} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{b.clientName}</span>
                    <span className="block truncate text-[13px] text-muted">{b.serviceName} · {staffName(b.staffId)}</span>
                  </span>
                  <span className="hidden text-sm font-medium tabular-nums sm:block">{eur(price(b, s.services))}</span>
                  <Badge tone={statusMeta[b.status].tone} dot>{statusMeta[b.status].label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Próximas citas" sub="Después de hoy" />
          <ul className="space-y-1 px-3 pb-3">
            {upcoming.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-zinc-50">
                <Avatar name={b.clientName} size={30} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{b.clientName}</span><span className="block truncate text-xs capitalize text-muted">{fmtDate(b.startAt.slice(0, 10))} · {b.startAt.slice(11, 16)} · {b.serviceName}</span></span>
              </li>
            ))}
            {upcoming.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted">Sin citas próximas.</p>}
          </ul>
          <div className="mx-3 mb-3 flex items-start gap-2.5 rounded-xl bg-accent-soft p-3.5 text-[13px] text-teal-900">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-accent" />
            <p>Comparte tu enlace <b>/book/{s.shop?.slug}</b> en Instagram y WhatsApp: tus clientes reservan solos, sin llamadas.</p>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Ingresos" sub="Últimos 7 días" action={<Badge tone="teal">{eur(last7.reduce((a, d) => a + d.income, 0))} total</Badge>} />
          <div className="px-4 pb-4"><AreaChart data={last7.map((d) => d.income)} labels={last7.map((d) => d.label)} format={eur} /></div>
        </Card>
        <Card>
          <CardHeader title="Actividad semanal" sub="Reservas por día" />
          <div className="px-5 pb-5 pt-2"><BarChart data={last7.map((d) => d.count)} labels={last7.map((d) => d.label)} format={(v) => `${v} reservas`} /></div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Actividad reciente de clientes" action={<Link href="/dashboard/clientes"><Button variant="ghost" className="px-2 py-1 text-[13px]">Ver clientes</Button></Link>} />
        <ul className="divide-y divide-line">
          {recent.map((b) => (
            <li key={b.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-zinc-50">
              <Avatar name={b.clientName} size={32} />
              <p className="min-w-0 flex-1 truncate text-sm"><b className="font-medium">{b.clientName}</b> <span className="text-muted">· {b.serviceName} con {staffName(b.staffId)}</span></p>
              <span className="text-[13px] capitalize text-muted">{fmtDate(b.startAt.slice(0, 10))}</span>
              <Badge tone={statusMeta[b.status].tone}>{statusMeta[b.status].label}</Badge>
            </li>
          ))}
        </ul>
      </Card>
      <NewBookingModal open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
