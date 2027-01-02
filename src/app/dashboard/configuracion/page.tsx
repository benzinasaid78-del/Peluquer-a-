"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Building2, CalendarOff, Copy, CreditCard, MonitorPlay, Palette, QrCode, Scissors, Settings2, Stamp, Trash2, TriangleAlert, UserRound } from "lucide-react";
import { useStore } from "@/lib/store";
import { cleanSlug, slugError } from "@/lib/slug";
import { Badge, Button, Card, CardHeader, Field, Input, Modal, Select, Toggle, cx } from "@/components/ui";
import { PageHead } from "@/components/shell";
import { QrActions } from "@/components/qr";
import type { DayHours } from "@/lib/types";

const SECTIONS = [
  { id: "negocio", label: "Información del negocio", icon: Building2 },
  { id: "horarios", label: "Horarios de apertura", icon: CalendarOff },
  { id: "servicios", label: "Servicios", icon: Scissors },
  { id: "empleados", label: "Empleados", icon: UserRound },
  { id: "personalizacion", label: "Personalización", icon: Palette },
  { id: "notificaciones", label: "Notificaciones", icon: Bell },
  { id: "preferencias", label: "Preferencias", icon: Settings2 },
  { id: "fidelidad", label: "Fidelidad y QR", icon: Stamp },
  { id: "suscripcion", label: "Suscripción", icon: CreditCard },
] as const;
type Section = (typeof SECTIONS)[number]["id"];
const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ACCENTS = [{ name: "Verde azulado", value: "#0f766e" }, { name: "Negro", value: "#18181b" }, { name: "Azul", value: "#1d4ed8" }, { name: "Violeta", value: "#6d28d9" }, { name: "Rosa", value: "#be123c" }];

export default function Configuracion() {
  const s = useStore();
  const [section, setSection] = useState<Section>("negocio");
  const [shop, setShop] = useState({ name: s.shop?.name ?? "", phone: s.shop?.phone ?? "", address: s.shop?.address ?? "", loyaltyStampsForReward: s.shop?.loyaltyStampsForReward ?? 10, loyaltyReward: s.shop?.loyaltyReward ?? "", loyaltyAbsenceWeeks: s.shop?.loyaltyAbsenceWeeks ?? 4, slotIntervalMinutes: s.shop?.slotIntervalMinutes ?? 60 });
  const [days, setDays] = useState<DayHours[]>(s.days);
  const [closure, setClosure] = useState({ date: "", reason: "" });
  const [accent, setAccent] = useState(ACCENTS[0].value);
  const [prefs, setPrefs] = useState({ whatsapp: true, sms: false, reminder24: true, reminder2: false, absence: true, lead: "30", cancelWindow: "2", language: "es" });
  const [slugInput, setSlugInput] = useState(s.shop?.slug ?? "");
  const [slugErr, setSlugErr] = useState("");
  const [confirmSlug, setConfirmSlug] = useState(false);
  const [savingSlug, setSavingSlug] = useState(false);
  useEffect(() => { setSlugInput(s.shop?.slug ?? ""); }, [s.shop?.slug]);
  const newSlug = cleanSlug(slugInput);
  const slugChanged = !!s.shop && newSlug !== s.shop.slug;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const saveNegocio = () => {
    if (!slugChanged) { void s.saveShop(shop); return; }
    const err = slugError(newSlug);
    if (err) { setSlugErr(err); return; }
    setSlugErr(""); setConfirmSlug(true);
  };
  const applySlug = async () => {
    setSavingSlug(true);
    const res = await s.changeSlug(newSlug);
    setSavingSlug(false); setConfirmSlug(false);
    if (!res.ok) { setSlugErr(res.error ?? "No se pudo cambiar el enlace."); return; }
    await s.saveShop(shop);
    s.toast(`Nuevo enlace: /book/${newSlug}`);
  };

  const row = (label: string, sub: string, control: React.ReactNode) => (
    <div className="flex items-center justify-between gap-4 border-b border-zinc-100 py-3.5 last:border-0">
      <div><p className="text-sm font-medium">{label}</p><p className="text-[13px] text-muted">{sub}</p></div>{control}
    </div>
  );

  return (
    <div className="anim-rise">
      <PageHead title="Configuración" sub="Todo lo de tu salón, en un solo sitio." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <Card className="h-fit min-w-0 max-w-full overflow-hidden p-2">
          <nav className="flex max-w-full gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {SECTIONS.map((x) => (
              <button key={x.id} onClick={() => setSection(x.id)} className={cx("flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition", section === x.id ? "bg-zinc-900 font-medium text-white shadow-card" : "text-ink-2 hover:bg-zinc-100")}>
                <x.icon size={16} className={section === x.id ? "text-teal-300" : "text-muted"} />{x.label}
              </button>
            ))}
          </nav>
        </Card>

        <div className="min-w-0">
          {section === "negocio" && (
            <Card>
              <CardHeader title="Información del negocio" sub="Datos públicos de tu salón." />
              <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                <Field label="Nombre del salón"><Input value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} /></Field>
                <Field label="Teléfono"><Input value={shop.phone} onChange={(e) => setShop({ ...shop, phone: e.target.value })} /></Field>
                <Field label="Dirección"><Input value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} /></Field>
                <div className="min-w-0 sm:col-span-2">
                  <Field label="Enlace de reservas" hint="Letras minúsculas, números y guiones (3–40). Compártelo en Instagram, WhatsApp y tu QR.">
                    <div className="flex min-w-0 items-stretch gap-2">
                      <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-line bg-surface shadow-card focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                        <span className="shrink-0 bg-zinc-50 px-3 py-2 text-sm text-muted">/book/</span>
                        <input value={slugInput} onChange={(e) => { setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); setSlugErr(""); }}
                          placeholder="barberia-2-mars" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="Enlace de reservas"
                          className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-ink placeholder:text-zinc-400 focus:outline-none" />
                      </div>
                      <Button type="button" variant="secondary" className="shrink-0" onClick={() => { void navigator.clipboard?.writeText(`${origin}/book/${newSlug || s.shop?.slug}`); s.toast("Enlace copiado"); }}>
                        <Copy size={15} /> Copiar
                      </Button>
                    </div>
                  </Field>
                  <p className="mt-1.5 break-all text-[13px] text-muted">{origin}/book/<b className="font-medium text-ink-2">{newSlug || "tu-salon"}</b></p>
                  {slugErr && <p className="mt-1.5 text-[13px] font-medium text-red-600">{slugErr}</p>}
                  {slugChanged && !slugErr && <p className="mt-1.5 flex items-start gap-1.5 text-[13px] text-amber-700"><TriangleAlert size={15} className="mt-0.5 shrink-0" /> Al guardar, el enlace actual /book/{s.shop?.slug} dejará de funcionar.</p>}
                </div>
                <Field label="Sellos para la recompensa"><Input type="number" min={2} max={30} value={shop.loyaltyStampsForReward} onChange={(e) => setShop({ ...shop, loyaltyStampsForReward: Number(e.target.value) })} /></Field>
                <Field label="Recompensa de fidelidad"><Input value={shop.loyaltyReward} onChange={(e) => setShop({ ...shop, loyaltyReward: e.target.value })} /></Field>
              </div>
              <div className="flex justify-end border-t border-line px-5 py-3.5"><Button onClick={saveNegocio}>Guardar cambios</Button></div>
            </Card>
          )}

          {section === "horarios" && (
            <>
              <Card>
                <CardHeader title="Horarios de apertura" sub="Con pausa de mediodía si la tienes." />
                <div className="space-y-1 px-5 pb-4">
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                    const day = days.find((x) => x.day === d)!;
                    const set = (patch: Partial<DayHours>) => setDays(days.map((x) => x.day === d ? { ...x, ...patch } : x));
                    return (
                      <div key={d} className="flex flex-wrap items-center gap-2 border-b border-zinc-100 py-2.5 last:border-0">
                        <span className="w-24 text-sm font-medium">{DAY_NAMES[d]}</span>
                        <Toggle checked={!day.closed} onChange={(v) => set({ closed: !v })} label={`Abrir ${DAY_NAMES[d]}`} />
                        {day.closed ? <span className="text-sm text-muted">Cerrado</span> : (
                          <span className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
                            <Input type="time" className="w-28 py-1.5" value={day.open} onChange={(e) => set({ open: e.target.value })} />—
                            <Input type="time" className="w-28 py-1.5" value={day.breakStart ?? ""} onChange={(e) => set({ breakStart: e.target.value })} />
                            <span className="text-xs">pausa</span>
                            <Input type="time" className="w-28 py-1.5" value={day.breakEnd ?? ""} onChange={(e) => set({ breakEnd: e.target.value })} />—
                            <Input type="time" className="w-28 py-1.5" value={day.close} onChange={(e) => set({ close: e.target.value })} />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-end border-t border-line px-5 py-3.5"><Button onClick={() => s.saveDays(days)}>Guardar horario</Button></div>
              </Card>
              <Card className="mt-4">
                <CardHeader title="Intervalo entre reservas" sub="Cada cuánto puede empezar una cita nueva en tu página de reservas." />
                <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                  <Field label="Tiempo entre inicios de cita" hint="Si tardas una hora con cada cliente, déjalo en 60 minutos: las horas ofrecidas serán 10:00, 11:00, 12:00…">
                    <Select value={shop.slotIntervalMinutes} onChange={(e) => setShop({ ...shop, slotIntervalMinutes: Number(e.target.value) })}>
                      {[15, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m === 60 ? "60 minutos (1 hora)" : m === 90 ? "90 minutos (1 h 30)" : m === 120 ? "120 minutos (2 horas)" : `${m} minutos`}</option>)}
                    </Select>
                  </Field>
                  <p className="self-end pb-2 text-[13px] leading-relaxed text-muted">La duración de cada servicio se sigue respetando: un servicio de 90 minutos ocupará su tiempo completo aunque el intervalo sea de 60.</p>
                </div>
                <div className="flex justify-end border-t border-line px-5 py-3.5"><Button onClick={() => s.saveShop({ slotIntervalMinutes: shop.slotIntervalMinutes })}>Guardar intervalo</Button></div>
              </Card>
              <Card className="mt-4">
                <CardHeader title="Vacaciones y cierres" sub="Días en los que no se aceptan reservas." />
                <div className="px-5 pb-5">
                  <ul className="divide-y divide-zinc-100">
                    {s.closures.map((c) => (
                      <li key={c.id} className="flex items-center justify-between py-2.5 text-sm"><span><b className="font-medium">{c.date}</b> <span className="text-muted">{c.reason}</span></span>
                        <Button variant="ghost" aria-label="Borrar cierre" className="text-red-600 hover:bg-red-50" onClick={() => s.deleteClosure(c.id)}><Trash2 size={16} /></Button></li>
                    ))}
                    {s.closures.length === 0 && <li className="py-3 text-sm text-muted">Sin cierres programados.</li>}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Input type="date" className="w-44" value={closure.date} onChange={(e) => setClosure({ ...closure, date: e.target.value })} />
                    <Input className="min-w-44 flex-1" placeholder="Motivo (vacaciones, festivo…)" value={closure.reason} onChange={(e) => setClosure({ ...closure, reason: e.target.value })} />
                    <Button variant="secondary" disabled={!closure.date} onClick={async () => { await s.addClosure(closure.date, closure.reason); setClosure({ date: "", reason: "" }); }}>Cerrar ese día</Button>
                  </div>
                </div>
              </Card>
            </>
          )}

          {section === "servicios" && (
            <Card><CardHeader title="Servicios" sub="Gestiona tu catálogo completo." />
              <div className="px-5 pb-5"><p className="mb-4 text-sm text-muted">Tienes {s.services.length} servicios, {s.services.filter((x) => x.active).length} activos en tu página de reservas.</p>
              <Link href="/dashboard/servicios"><Button>Ir a Servicios</Button></Link></div></Card>
          )}
          {section === "empleados" && (
            <Card><CardHeader title="Empleados" sub="Gestiona tu equipo." />
              <div className="px-5 pb-5"><p className="mb-4 text-sm text-muted">Tienes {s.staff.length} empleados, {s.staff.filter((x) => x.active).length} aceptando reservas.</p>
              <Link href="/dashboard/empleados"><Button>Ir a Empleados</Button></Link></div></Card>
          )}

          {section === "personalizacion" && (
            <Card><CardHeader title="Personalización" sub="La imagen de tu página pública de reservas." />
              <div className="px-5 pb-5">
                {row("Color principal", "Botones y acentos de tu página.", (
                  <span className="flex gap-2">{ACCENTS.map((a) => (
                    <button key={a.value} title={a.name} aria-label={a.name} onClick={() => { setAccent(a.value); s.toast(`Color ${a.name} seleccionado`); }}
                      className={cx("h-8 w-8 cursor-pointer rounded-full transition hover:scale-110", accent === a.value && "ring-2 ring-offset-2 ring-zinc-400")} style={{ background: a.value }} />
                  ))}</span>
                ))}
                {row("Mostrar reseñas", "Valoraciones de clientes en la página pública.", <Toggle checked onChange={() => s.toast("Preferencias guardadas")} label="Reseñas" />)}
                {row("Mostrar precios", "Precios visibles antes de reservar.", <Toggle checked onChange={() => s.toast("Preferencias guardadas")} label="Precios" />)}
                <div className="mt-4 rounded-xl border border-line p-4" style={{ borderTop: `3px solid ${accent}` }}>
                  <p className="text-sm font-semibold">{s.shop?.name}</p><p className="text-[13px] text-muted">{s.shop?.address}</p>
                  <span className="mt-3 inline-block rounded-lg px-3.5 py-2 text-sm font-medium text-white" style={{ background: accent }}>Reservar cita</span>
                </div>
              </div></Card>
          )}

          {section === "notificaciones" && (
            <Card><CardHeader title="Notificaciones" sub="Recordatorios automáticos para tus clientes." />
              <div className="px-5 pb-5">
                {row("WhatsApp", "Canal principal de recordatorios.", <Toggle checked={prefs.whatsapp} onChange={(v) => setPrefs({ ...prefs, whatsapp: v })} label="WhatsApp" />)}
                {row("SMS", "Canal alternativo si WhatsApp falla.", <Toggle checked={prefs.sms} onChange={(v) => setPrefs({ ...prefs, sms: v })} label="SMS" />)}
                {row("Recordatorio 24 h antes", "Con enlace para cancelar o cambiar.", <Toggle checked={prefs.reminder24} onChange={(v) => setPrefs({ ...prefs, reminder24: v })} label="24 horas" />)}
                {row("Recordatorio 2 h antes", "Un último aviso el mismo día.", <Toggle checked={prefs.reminder2} onChange={(v) => setPrefs({ ...prefs, reminder2: v })} label="2 horas" />)}
                {row("«Te echamos de menos»", "Si un cliente no vuelve en 4 semanas.", <Toggle checked={prefs.absence} onChange={(v) => setPrefs({ ...prefs, absence: v })} label="Ausencia" />)}
              </div>
              <div className="flex justify-end border-t border-line px-5 py-3.5"><Button onClick={() => s.toast("Notificaciones guardadas")}>Guardar</Button></div></Card>
          )}

          {section === "preferencias" && (
            <Card><CardHeader title="Preferencias" sub="Reglas de reserva de tu salón." />
              <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                <Field label="Antelación mínima para reservar"><Select value={prefs.lead} onChange={(e) => setPrefs({ ...prefs, lead: e.target.value })}><option value="0">Sin mínimo</option><option value="30">30 minutos</option><option value="60">1 hora</option><option value="120">2 horas</option></Select></Field>
                <Field label="Cancelación gratuita hasta"><Select value={prefs.cancelWindow} onChange={(e) => setPrefs({ ...prefs, cancelWindow: e.target.value })}><option value="1">1 hora antes</option><option value="2">2 horas antes</option><option value="24">24 horas antes</option></Select></Field>
                <Field label="Idioma"><Select value={prefs.language} onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}><option value="es">Español (España)</option></Select></Field>
                <Field label="Zona horaria"><Input value="Europe/Madrid" disabled /></Field>
              </div>
              <div className="flex justify-end border-t border-line px-5 py-3.5"><Button onClick={() => s.toast("Preferencias guardadas")}>Guardar</Button></div></Card>
          )}


          {section === "fidelidad" && (
            <div className="space-y-4">
              <Card><CardHeader title="Tarjeta de fidelidad" sub="Sellos, recompensa y recordatorio de ausencia." />
                <div className="grid gap-3 px-5 pb-5 sm:grid-cols-3">
                  <Field label="Sellos para la recompensa"><Input type="number" min={2} max={30} value={shop.loyaltyStampsForReward} onChange={(e) => setShop({ ...shop, loyaltyStampsForReward: Number(e.target.value) })} /></Field>
                  <Field label="Recompensa"><Input value={shop.loyaltyReward} onChange={(e) => setShop({ ...shop, loyaltyReward: e.target.value })} /></Field>
                  <Field label="«Te echamos de menos» tras (semanas)"><Input type="number" min={1} max={52} value={shop.loyaltyAbsenceWeeks} onChange={(e) => setShop({ ...shop, loyaltyAbsenceWeeks: Number(e.target.value) })} /></Field>
                </div>
                <div className="flex justify-end border-t border-line px-5 py-3.5"><Button onClick={() => s.saveShop(shop)}>Guardar cambios</Button></div>
              </Card>
              <Card><CardHeader title="Código QR de reservas" sub="Para el escaparate, el mostrador o tus redes." />
                <div className="px-5 pb-5">{s.shop && <QrActions value={`${window.location.origin}/book/${s.shop.slug}`} title={s.shop.name} subtitle="Escanea y reserva tu cita" />}</div>
              </Card>
              <Card><CardHeader title="Pantalla del salón (TV)" sub="Citas de hoy en directo para el televisor del salón." />
                <div className="space-y-3 px-5 pb-5 text-sm leading-relaxed text-ink-2">
                  <p className="flex items-start gap-2"><MonitorPlay size={17} className="mt-0.5 shrink-0 text-accent" />
                    Abre este enlace en el navegador de tu televisor o tablet y pulsa «Pantalla completa». Muestra quién está ahora, las siguientes citas de hoy y cuánto falta para cada una. Se actualiza sola con cada reserva, cancelación o cita completada, sin iniciar sesión y sin mostrar teléfonos (solo el nombre de pila).</p>
                  {s.shop && <p className="break-all rounded-lg bg-canvas px-3 py-2 text-[13px]">{origin}/display/<b>{s.shop.slug}</b></p>}
                  <div className="flex flex-wrap gap-2">
                    {s.shop && <a href={`/display/${s.shop.slug}`} target="_blank" rel="noreferrer"><Button>Abrir pantalla</Button></a>}
                    <Button variant="secondary" onClick={() => { void navigator.clipboard?.writeText(`${origin}/display/${s.shop?.slug}`); s.toast("Enlace de la pantalla copiado"); }}>
                      <Copy size={15} /> Copiar enlace
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {section === "suscripcion" && (
            <Card><CardHeader title="Suscripción" sub="Tu plan en PeluBenzi." action={<Badge tone="teal">Activa</Badge>} />
              <div className="px-5 pb-5">
                <div className="rounded-xl border border-line bg-canvas p-5">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div><p className="text-sm font-medium text-muted">Plan Pro</p><p className="mt-1 text-3xl font-semibold tracking-tight">29 €<span className="text-base font-normal text-muted">/mes</span></p></div>
                    <Badge tone="teal">Renueva el 1 de cada mes</Badge>
                  </div>
                  <ul className="mt-4 grid gap-1.5 text-sm text-ink-2 sm:grid-cols-2">
                    {["Reservas ilimitadas", "Página pública con QR", "Recordatorios WhatsApp", "Tarjeta de fidelidad", "Clientes e informes", "Soporte en español"].map((f) => <li key={f} className="flex gap-2"><span className="text-accent">✓</span>{f}</li>)}
                  </ul>
                </div>
                <div className="mt-4 flex flex-wrap gap-2"><Button variant="secondary" onClick={() => s.toast("La facturación se activa con tu primer pago")}>Ver facturas</Button><Button variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => s.toast("Escríbenos para cancelar sin permanencia")}>Cancelar suscripción</Button></div>
              </div></Card>
          )}
        </div>
      </div>

      <Modal open={confirmSlug} onClose={() => setConfirmSlug(false)} title="¿Cambiar tu enlace de reservas?"
        sub={`De /book/${s.shop?.slug} a /book/${newSlug}`}>
        <div className="space-y-3 text-sm leading-relaxed text-ink-2">
          <p className="flex items-start gap-2"><TriangleAlert size={17} className="mt-0.5 shrink-0 text-amber-600" />
            El enlace antiguo <b>/book/{s.shop?.slug}</b> dejará de funcionar en cuanto guardes.</p>
          <p>Si tienes un <b>código QR impreso</b> con el enlace antiguo, también dejará de funcionar: tendrás que imprimir el QR nuevo desde «Fidelidad y QR» y sustituirlo en tu escaparate y mostrador.</p>
          <p className="break-all rounded-lg bg-canvas px-3 py-2 text-[13px]">Nuevo enlace: <b>{origin}/book/{newSlug}</b></p>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmSlug(false)}>Cancelar</Button>
          <Button disabled={savingSlug} onClick={() => void applySlug()}>{savingSlug ? "Cambiando…" : "Sí, cambiar el enlace"}</Button>
        </div>
      </Modal>
    </div>
  );
}
