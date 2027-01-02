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
    <main className="min-h-dvh bg-canvas pb-16">
      <div className="relative overflow-hidden bg-ink text-white">
        <div className="absolute inset-0 opacity-[.14]" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, #2dd4bf 0, transparent 42%), radial-gradient(circle at 85% 10%, #f59e0b 0, transparent 36%)" }} />
        <div className="relative mx-auto max-w-md px-5 pb-10 pt-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20"><Scissors size={26} /></span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">{card.shopName}</h1>
          <p className="mt-1 text-zinc-300">Tarjeta de fidelidad de {card.clientName}</p>
        </div>
      </div>
      <div className="mx-auto max-w-md px-4">
        <Card className="anim-rise -mt-6 p-6 text-center">
          {left === 0 ? (
            <><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent"><Gift size={30} /></span>
            <h2 className="mt-3 text-2xl font-semibold">¡Recompensa conseguida!</h2>
            <p className="mt-1 text-muted">Enséñala en el salón: <b className="text-ink">{card.reward}</b></p></>
          ) : (
            <><h2 className="text-xl font-semibold">Te {left === 1 ? "falta 1 sello" : `faltan ${left} sellos`}</h2>
            <p className="mt-1 text-sm text-muted">para conseguir: <b className="text-ink">{card.reward}</b></p></>
          )}
          <div className="mx-auto mt-5 grid max-w-xs grid-cols-5 gap-2.5">
            {Array.from({ length: goal }, (_, i) => (
              <span key={i} className={`flex aspect-square items-center justify-center rounded-full border ${i < filled ? "border-accent bg-accent text-white" : "border-line bg-canvas text-zinc-300"}`}>
                {i === goal - 1 ? <Award size={18} /> : <Stamp size={16} />}
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm font-medium">{card.stamps}/{goal} sellos</p>
          <div className="mt-5"><QrBox value={url} size={170} /></div>
          <p className="mx-auto mt-3 max-w-xs text-[13px] leading-relaxed text-muted">Guarda esta página en tu móvil y enseña el código en el salón para sumar tu sello en cada visita.</p>
          <Link href={`/book/${card.shopSlug}`}><Button variant="accent" className="mt-5 w-full"><CalendarPlus size={16} /> Reservar cita</Button></Link>
          <Link href={`/dashboard/fidelidad?token=${token}`} className="mt-4 block text-[13px] text-muted underline-offset-2 hover:underline">Soy el salón: añadir sello</Link>
        </Card>
      </div>
    </main>
  );
}
