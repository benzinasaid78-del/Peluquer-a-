"use client";
import { CalendarCheck2, Euro, Repeat, UserX } from "lucide-react";
import { eur, useStore } from "@/lib/store";
import { Avatar, Card, CardHeader } from "@/components/ui";
import { PageHead } from "@/components/shell";
import { AreaChart, BarChart, Donut } from "@/components/charts";
import { dateKey } from "@/lib/availability";

export default function Estadisticas() {
  const s = useStore();
  const price = (b: (typeof s.bookings)[number]) => b.priceEur ?? s.services.find((x) => x.id === b.serviceId)?.priceEur ?? 0;
  const active = s.bookings.filter((b) => b.status !== "cancelled");
  const income = active.filter((b) => b.status === "done" || b.status === "confirmed").reduce((a, b) => a + price(b), 0);
  const noShows = s.bookings.filter((b) => b.status === "no_show").length;
  const returning = s.clients.filter((c) => s.bookings.filter((b) => b.clientPhone === c.phone).length > 1).length;

  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    const key = dateKey(d);
    const day = active.filter((b) => b.startAt.startsWith(key));
    return { label: String(d.getDate()), income: day.reduce((a, b) => a + price(b), 0), count: day.length };
  });
  const byHour = Array.from({ length: 11 }, (_, i) => 10 + i).map((h) => ({
    label: `${h}h`, count: active.filter((b) => Number(b.startAt.slice(11, 13)) === h).length,
  }));
  const byService = s.services.map((svc, i) => ({
    label: svc.name, value: active.filter((b) => b.serviceId === svc.id).length,
    color: ["#0f766e", "#18181b", "#d97706", "#2563eb", "#7c3aed", "#e11d48"][i % 6],
  })).filter((x) => x.value > 0);
  const byStaff = s.staff.map((person) => ({
    person, count: active.filter((b) => b.staffId === person.id).length,
    income: active.filter((b) => b.staffId === person.id).reduce((a, b) => a + price(b), 0),
  })).sort((a, b) => b.income - a.income);
  const maxStaff = Math.max(...byStaff.map((x) => x.income), 1);

  const stats = [
    { label: "Reservas totales", value: String(active.length), icon: CalendarCheck2 },
    { label: "Ingresos registrados", value: eur(income), icon: Euro },
    { label: "Tasa de faltas", value: `${active.length ? Math.round((noShows / Math.max(s.bookings.length, 1)) * 100) : 0}%`, icon: UserX },
    { label: "Clientes que repiten", value: String(returning), icon: Repeat },
  ];

  return (
    <div className="anim-rise">
      <PageHead title="Estadísticas" sub="Cómo va tu negocio, sin ruido." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((st) => (
          <Card key={st.label} className="p-4 transition hover:shadow-pop">
            <div className="flex items-center justify-between"><p className="text-[13px] font-medium text-muted">{st.label}</p><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent"><st.icon size={16} /></span></div>
            <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight">{st.value}</p>
          </Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Ingresos" sub="Últimos 14 días" />
          <div className="px-4 pb-4"><AreaChart data={last14.map((d) => d.income)} labels={last14.map((d) => d.label)} format={eur} /></div>
        </Card>
        <Card>
          <CardHeader title="Servicios más reservados" sub="Por número de reservas" />
          <div className="px-5 pb-5">{byService.length ? <Donut parts={byService} /> : <p className="py-8 text-center text-sm text-muted">Aún sin datos.</p>}</div>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Horas punta" sub="Reservas por hora del día" />
          <div className="px-5 pb-5 pt-2"><BarChart data={byHour.map((h) => h.count)} labels={byHour.map((h) => h.label)} format={(v) => `${v} reservas`} /></div>
        </Card>
        <Card>
          <CardHeader title="Rendimiento del equipo" sub="Ingresos por empleado" />
          <ul className="space-y-3 px-5 pb-5">
            {byStaff.map(({ person, count, income: inc }) => (
              <li key={person.id}>
                <div className="mb-1.5 flex items-center gap-2.5">
                  <Avatar name={person.name} size={28} />
                  <span className="flex-1 truncate text-sm font-medium">{person.name}</span>
                  <span className="text-[13px] text-muted">{count} citas</span>
                  <span className="text-sm font-semibold tabular-nums">{eur(inc)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(inc / maxStaff) * 100}%` }} /></div>
              </li>
            ))}
            {byStaff.length === 0 && <p className="py-6 text-center text-sm text-muted">Aún sin equipo.</p>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
