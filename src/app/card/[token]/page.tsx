"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { Award, CalendarPlus, Gift, Scissors, Stamp } from "lucide-react";
import { db, firebaseConfigured } from "@/lib/firebase";
import { QrBox } from "@/components/qr";
import { Button, Card, Skeleton } from "@/components/ui";
import type { PublicCard } from "@/lib/types";

export default function CardPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [card, setCard] = useState<PublicCard | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!firebaseConfigured) { setError("Tarjeta no disponible en demostración."); return; }
    getDoc(doc(db(), "publicCards", token))
      .then((snap) => snap.exists() ? setCard({ id: snap.id, ...snap.data() } as PublicCard) : setError("No encontramos esta tarjeta. Pide un enlace nuevo en el salón."))
      .catch(() => setError("No pudimos cargar tu tarjeta. Inténtalo de nuevo."));
  }, [token]);

  if (!card) return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      {error ? <Card className="p-8 text-center"><p className="font-medium">{error}</p></Card> : <><Skeleton className="h-44" /><Skeleton className="h-64" /></>}
    </main>
  );
  const goal = card.stampsForReward || 10;
  const filled = Math.min(card.stamps, goal);
  const left = Math.max(0, goal - card.stamps);
  const url = typeof window !== "undefined" ? window.location.href : "";
  return (
    <main className="flex min-h-dvh flex-col overflow-x-clip bg-canvas pb-4">
      <div className="relative overflow-hidden bg-ink text-white">
        <div className="absolute inset-0 opacity-[.14]" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, #2dd4bf 0, transparent 42%), radial-gradient(circle at 85% 10%, #f59e0b 0, transparent 36%)" }} />
        <div className="relative mx-auto flex max-w-md items-center gap-3 px-5 pb-9 pt-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20"><Scissors size={21} /></span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold leading-tight tracking-tight">{card.shopName}</h1>
            <p className="truncate text-sm text-zinc-300">Tarjeta de fidelidad de {card.clientName}</p>
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md px-4">
        <Card className="anim-rise -mt-5 p-5 text-center">
          {left === 0 ? (
            <><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent"><Gift size={24} /></span>
            <h2 className="mt-2 text-[22px] font-semibold leading-tight">¡Recompensa conseguida!</h2>
            <p className="mt-0.5 text-sm text-muted">Enséñala en el salón: <b className="text-ink">{card.reward}</b></p></>
          ) : (
            <><h2 className="text-xl font-semibold leading-tight">Te {left === 1 ? "falta 1 sello" : `faltan ${left} sellos`}</h2>
            <p className="mt-0.5 text-sm text-muted">para conseguir: <b className="text-ink">{card.reward}</b></p></>
          )}
          <div className="mx-auto mt-3.5 flex max-w-[320px] flex-wrap justify-center gap-2">
            {Array.from({ length: goal }, (_, i) => (
              <span key={i} className={`flex h-11 w-11 items-center justify-center rounded-full border ${i < filled ? "border-accent bg-accent text-white" : "border-line bg-canvas text-zinc-300"}`}>
                {i === goal - 1 ? <Award size={17} /> : <Stamp size={15} />}
              </span>
            ))}
          </div>
          <p className="mt-2.5 text-sm font-medium">{card.stamps}/{goal} sellos</p>
          <div className="mt-3"><QrBox value={url} size={175} /></div>
          <p className="mx-auto mt-2.5 max-w-xs text-xs leading-snug text-muted">Guarda esta página en tu móvil y enseña el código en el salón para sumar tu sello en cada visita.</p>
          <Link href={`/book/${card.shopSlug}`}><Button variant="accent" className="mt-3.5 w-full py-2.5"><CalendarPlus size={16} /> Reservar cita</Button></Link>
        </Card>
      </div>
    </main>
  );
}
