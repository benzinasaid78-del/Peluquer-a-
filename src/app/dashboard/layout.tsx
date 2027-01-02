"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { StoreProvider, useStore } from "@/lib/store";
import Shell, { Logo } from "@/components/shell";
import { Button, Card, Field, Input, Skeleton } from "@/components/ui";
import { ArrowRight, CalendarCheck2 } from "lucide-react";

function Gate({ children }: { children: ReactNode }) {
  const s = useStore();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  if (s.loading) return (
    <div className="mx-auto max-w-5xl space-y-4 p-6"><Skeleton className="h-8 w-56" /><div className="grid gap-4 sm:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}</div><Skeleton className="h-72" /></div>
  );
  if (!s.demo && !s.user) return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <Card className="anim-rise w-full max-w-sm p-8 text-center">
        <div className="mb-5 flex justify-center"><Logo /></div>
        <CalendarCheck2 className="mx-auto mb-3 text-accent" size={28} />
        <h1 className="text-lg font-semibold tracking-tight">Tu agenda te espera</h1>
        <p className="mt-1 text-sm text-muted">Inicia sesión para ver las reservas de tu salón.</p>
        <Link href="/login"><Button className="mt-5 w-full">Entrar <ArrowRight size={16} /></Button></Link>
      </Card>
    </main>
  );
  if (!s.shop) return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <Card className="anim-rise w-full max-w-md p-8">
        <div className="mb-5"><Logo /></div>
        <h1 className="text-lg font-semibold tracking-tight">Crea tu salón</h1>
        <p className="mt-1 text-sm text-muted">En un minuto tendrás tu página de reservas lista para compartir.</p>
        <div className="mt-5 space-y-3">
          <Field label="Nombre del salón"><Input placeholder="Barbería Central" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Enlace de reservas" hint={`pelubenzi.es/book/${slug || "tu-salon"}`}>
            <Input placeholder="barberia-central" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />
          </Field>
          <Button className="w-full" disabled={!name.trim() || !slug.trim()} onClick={() => s.createShop(name, slug)}>Crear salón</Button>
        </div>
      </Card>
    </main>
  );
  return <Shell>{children}</Shell>;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <StoreProvider><Gate>{children}</Gate></StoreProvider>;
}
