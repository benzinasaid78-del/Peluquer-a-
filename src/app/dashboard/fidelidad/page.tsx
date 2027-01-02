"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { Gift, HeartHandshake, QrCode, Stamp } from "lucide-react";
import { db, firebaseConfigured } from "@/lib/firebase";
import { cleanPhone } from "@/lib/loyalty";
import { useStore } from "@/lib/store";
import { Button, Card, CardHeader, EmptyState, Field, Input } from "@/components/ui";
import { QrActions } from "@/components/qr";
import { PageHead } from "@/components/shell";
import type { PublicCard } from "@/lib/types";

function FidelidadInner() {
  const s = useStore();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [form, setForm] = useState({ name: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ message: string; stamps: number; token: string; rewardReached?: boolean } | null>(null);
  const [scanned, setScanned] = useState<PublicCard | null>(null);
  const goal = s.shop?.loyaltyStampsForReward || 10;
  const weeks = s.shop?.loyaltyAbsenceWeeks || 4;

  useEffect(() => {
    if (!token || !firebaseConfigured) return;
    getDoc(doc(db(), "publicCards", token)).then((snap) => {
      if (snap.exists()) {
        const c = { id: snap.id, ...snap.data() } as PublicCard;
        setScanned(c);
        const client = s.clients.find((x) => x.name === c.clientName);
        if (client) setForm({ name: client.name, phone: client.phone });
        else setForm((f) => ({ ...f, name: c.clientName }));
      }
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, s.clients.length]);

  const current = useMemo(() => s.loyalty.find((l) => cleanPhone(l.phone ?? "") === cleanPhone(form.phone) && form.phone), [s.loyalty, form.phone]);

  const absent = useMemo(() => {
    const cutoff = Date.now() - weeks * 7 * 864e5;
    return s.clients.map((c) => {
      const mine = s.bookings.filter((b) => b.clientPhone === c.phone && (b.status === "done" || b.status === "confirmed")).sort((a, b) => a.startAt.localeCompare(b.startAt));
      const last = mine[mine.length - 1]?.startAt;
      const reminded = c.lastAbsenceReminderAt ? new Date(c.lastAbsenceReminderAt).getTime() : 0;
      return { c, last, due: !!last && new Date(last).getTime() < cutoff && reminded < cutoff };
    }).filter((x) => x.due);
  }, [s.clients, s.bookings, weeks]);

  async function add(force = false) {
    if (form.phone.trim().length < 6) { s.toast("Escribe el teléfono del cliente"); return; }
    setBusy(true);
    try {
      const r = await s.addStamp(form.name, form.phone, force);
      if (r.duplicate) {
        if (window.confirm(`${r.message}`)) { await add(true); return; }
      } else { setResult(r); s.toast(r.message); }
    } finally { setBusy(false); }
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <div className="anim-rise">
      <PageHead title="Fidelidad" sub="Sellos, recompensas y clientes que hace tiempo que no vienen." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Añadir sello en el mostrador" sub={scanned ? `Tarjeta escaneada de ${scanned.clientName} · ${scanned.stamps}/${goal} sellos` : "Escanea el QR del cliente o escribe su teléfono."} />
          <div className="space-y-3 px-5 pb-5">
            <Field label="Nombre"><Input placeholder="Nombre del cliente" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Teléfono"><Input placeholder="600 000 000" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            {current && <p className="text-sm text-muted">Sellos actuales: <b className="text-ink">{current.stamps}/{goal}</b></p>}
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || form.phone.trim().length < 6} onClick={() => add()}><Stamp size={16} /> Añadir sello</Button>
              <Button variant="secondary" disabled={busy || form.phone.trim().length < 6} onClick={async () => { setBusy(true); s.toast(await s.redeemReward(form.name, form.phone)); setBusy(false); }}>
                <Gift size={16} /> Canjear recompensa
              </Button>
              <Button variant="ghost" disabled={busy || form.phone.trim().length < 6} onClick={async () => {
                setBusy(true);
                const t = await s.cardTokenFor(form.name, form.phone);
                setResult({ message: "Tarjeta del cliente", stamps: current?.stamps ?? 0, token: t });
                setBusy(false);
              }}><QrCode size={16} /> Ver su tarjeta QR</Button>
            </div>
            {result?.rewardReached && <p className="rounded-xl bg-accent-soft px-4 py-3 font-medium text-accent">¡Recompensa conseguida! {s.shop?.loyaltyReward}</p>}
            {result?.token && result.token !== "demo" && (
              <div className="border-t border-line pt-4">
                <p className="mb-3 text-center text-sm font-medium">Tarjeta digital del cliente</p>
                <QrActions value={`${origin}/card/${result.token}`} title={`Tarjeta de ${form.name || "cliente"}`} subtitle={s.shop?.name} />
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="QR de reservas del salón" sub="Imprímelo para el escaparate o el mostrador." />
            <div className="px-5 pb-5">
              {s.shop && <QrActions value={`${origin}/book/${s.shop.slug}`} title={s.shop.name} subtitle="Escanea y reserva tu cita" />}
            </div>
          </Card>
          <Card>
            <CardHeader title="Te echamos de menos" sub={`Clientes sin venir desde hace más de ${weeks} semanas.`} />
            <div className="px-5 pb-5">
              {absent.length === 0 ? <EmptyState icon={<HeartHandshake size={20} />} title="Nadie ausente" sub="Todos tus clientes han venido hace poco." /> : (
                <ul className="divide-y divide-zinc-100">
                  {absent.map(({ c, last }) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <span><span className="block text-sm font-medium">{c.name}</span>
                      <span className="block text-[13px] text-muted">Última visita: {last?.slice(0, 10)} · {c.phone}</span></span>
                      <Button variant="secondary" onClick={() => s.sendAbsenceReminder(c)}>Registrar recordatorio</Button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-[13px] text-muted">El recordatorio queda registrado con el enlace de reserva. El envío por WhatsApp/SMS se activa al conectar el proveedor.</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function Fidelidad() {
  return <Suspense><FidelidadInner /></Suspense>;
}
