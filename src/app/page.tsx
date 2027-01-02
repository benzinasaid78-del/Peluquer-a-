import Link from "next/link";
import { ArrowRight, BellRing, CalendarCheck2, ChartColumn, QrCode, Scissors, ShieldCheck, Stamp, Star } from "lucide-react";
import { Logo } from "@/components/shell";

const FEATURES = [
  { icon: QrCode, title: "Página de reservas con QR", text: "Tu enlace propio para Instagram, WhatsApp y el escaparate. Tus clientes reservan solos, sin app y sin registro." },
  { icon: CalendarCheck2, title: "Agenda sin dobles reservas", text: "Cada profesional, cada servicio y cada hora bajo control. Imposible que dos clientes ocupen el mismo hueco." },
  { icon: BellRing, title: "Recordatorios automáticos", text: "Avisos por WhatsApp antes de la cita para que nadie falte. Menos huecos vacíos, más ingresos." },
  { icon: Stamp, title: "Tarjeta de fidelidad digital", text: "Sellos en el móvil del cliente y recompensa automática. Y un «te echamos de menos» si no vuelve." },
  { icon: ChartColumn, title: "Informes claros", text: "Ingresos, horas punta, faltas y clientes que repiten. Decisiones con datos, no con intuición." },
  { icon: ShieldCheck, title: "Datos protegidos", text: "Solo nombre y teléfono, cada salón aislado de los demás y copias en la nube de Google." },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm font-medium text-ink-2 md:flex">
            <a href="#funciones" className="transition hover:text-ink">Funciones</a>
            <a href="#precio" className="transition hover:text-ink">Precio</a>
            <Link href="/book/barberia-central" className="transition hover:text-ink">Ver demo</Link>
          </nav>
          <span className="flex items-center gap-2">
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-ink-2 transition hover:bg-zinc-100">Entrar</Link>
            <Link href="/dashboard" className="rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white shadow-card transition hover:bg-ink-2">Empezar gratis</Link>
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-16 text-center sm:pt-24">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-ink-2 shadow-card">
          <Star size={13} className="fill-amber-400 text-amber-400" /> Para barberías, peluquerías y centros de estética
        </span>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
          Tu agenda llena,<br />sin coger el teléfono.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted">
          Reservas online, recordatorios y fidelidad en una sola herramienta sencilla, pensada para usarla desde el móvil entre cliente y cliente.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 font-medium text-white shadow-card transition hover:bg-ink-2 active:scale-[.98]">Crear mi salón <ArrowRight size={17} /></Link>
          <Link href="/book/barberia-central" className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 font-medium shadow-card transition hover:bg-zinc-50">Ver página de reservas</Link>
        </div>
        <p className="mt-4 text-[13px] text-muted">Sin permanencia · Configuración en 10 minutos · Soporte en español</p>

        <div className="anim-rise mx-auto mt-14 max-w-4xl overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-pop">
          <div className="flex items-center gap-1.5 border-b border-line bg-zinc-50 px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" /><span className="h-2.5 w-2.5 rounded-full bg-zinc-300" /><span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
            <span className="ml-3 rounded-md bg-surface px-2.5 py-0.5 text-xs text-muted ring-1 ring-line">pelubenzi.es/dashboard</span>
          </div>
          <div className="grid sm:grid-cols-[180px_1fr]">
            <div className="hidden border-r border-line p-4 sm:block">
              <Logo />
              <ul className="mt-5 space-y-1 text-sm">
                {["Inicio", "Calendario", "Reservas", "Clientes", "Servicios"].map((x, i) => (
                  <li key={x} className={i === 0 ? "rounded-lg bg-zinc-900 px-2.5 py-1.5 font-medium text-white" : "rounded-lg px-2.5 py-1.5 text-ink-2"}>{x}</li>
                ))}
              </ul>
            </div>
            <div className="p-5">
              <p className="font-semibold tracking-tight">Buenos días, Carlos</p>
              <p className="text-[13px] text-muted">Barbería Central · Hoy</p>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {[["Reservas hoy", "8"], ["Ingresos hoy", "132 €"], ["Pendientes", "2"]].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-line p-3"><p className="text-xs text-muted">{k}</p><p className="mt-1 text-xl font-semibold tracking-tight">{v}</p></div>
                ))}
              </div>
              <ul className="mt-4 divide-y divide-zinc-100">
                {[["10:00", "Miguel Ángel Torres", "Corte de pelo"], ["10:45", "Javier Navarro", "Corte + barba"], ["11:30", "María José León", "Tinte completo"]].map(([t, n, svc]) => (
                  <li key={t} className="flex items-center gap-3 py-2.5 text-sm"><span className="w-11 font-semibold tabular-nums">{t}</span><span className="h-8 w-1 rounded-full bg-accent/70" /><span className="flex-1"><span className="block font-medium">{n}</span><span className="block text-xs text-muted">{svc}</span></span><span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-inset ring-teal-600/20">Confirmada</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="funciones" className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Todo lo que necesita tu salón</h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-muted">Ni más ni menos. Herramientas pensadas para negocios pequeños que venden su tiempo.</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="rounded-2xl border border-line bg-canvas p-6 transition hover:shadow-card">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent"><f.icon size={19} /></span>
                <h3 className="mt-4 font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="precio" className="mx-auto max-w-6xl px-5 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <p className="text-sm font-medium text-muted">Plan Pro · todo incluido</p>
          <p className="mt-2 text-5xl font-semibold tracking-tight">29 €<span className="text-lg font-normal text-muted">/mes</span></p>
          <ul className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm text-ink-2">
            {["Reservas ilimitadas y equipo ilimitado", "Página pública con QR", "Recordatorios y fidelidad", "Informes y soporte en español", "Sin permanencia"].map((x) => (
              <li key={x} className="flex gap-2"><span className="text-accent">✓</span>{x}</li>
            ))}
          </ul>
          <Link href="/dashboard" className="mt-7 block rounded-xl bg-ink px-5 py-3 font-medium text-white shadow-card transition hover:bg-ink-2">Empezar ahora</Link>
          <p className="mt-3 text-xs text-muted">Un solo cliente que no falte ya paga el mes.</p>
        </div>
      </section>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
          <Logo />
          <p className="flex items-center gap-1.5"><Scissors size={14} /> Hecho para salones de España · Europe/Madrid</p>
        </div>
      </footer>
    </main>
  );
}
