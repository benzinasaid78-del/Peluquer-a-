"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { ArrowLeft, ArrowRight, Scissors } from "lucide-react";
import { auth, firebaseConfigured } from "@/lib/firebase";
import { Button, Card, Field, Input, Tabs } from "@/components/ui";
import { Logo } from "@/components/shell";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);

  async function go() {
    if (!firebaseConfigured) { router.push("/dashboard"); return; }
    setBusy(true); setMsg("");
    try {
      if (mode === "crear") await createUserWithEmailAndPassword(auth(), email, pass);
      else await signInWithEmailAndPassword(auth(), email, pass);
      router.push("/dashboard");
    } catch {
      setMsg(mode === "crear" ? "No se pudo crear la cuenta. ¿Email válido y contraseña de 6+ caracteres?" : "No se pudo entrar. Revisa email y contraseña.");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 opacity-[.14]" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, #2dd4bf 0, transparent 42%), radial-gradient(circle at 85% 85%, #f59e0b 0, transparent 36%)" }} />
        <div className="relative"><Logo dark /></div>
        <div className="relative mt-auto">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20"><Scissors size={22} /></span>
          <h1 className="mt-5 max-w-md text-4xl font-semibold leading-tight tracking-tight">Tu agenda llena, sin coger el teléfono.</h1>
          <p className="mt-3 max-w-md leading-relaxed text-zinc-300">Reservas online, recordatorios y fidelidad para barberías, peluquerías y centros de estética.</p>
        </div>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="anim-rise w-full max-w-sm">
          <Link href="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"><ArrowLeft size={15} /> Volver</Link>
          <div className="mb-6 lg:hidden"><Logo /></div>
          <h2 className="text-2xl font-semibold tracking-tight">{mode === "entrar" ? "Bienvenido de nuevo" : "Crea tu cuenta"}</h2>
          <p className="mt-1 text-sm text-muted">{mode === "entrar" ? "Entra para ver la agenda de tu salón." : "En un minuto tendrás tu página de reservas."}</p>
          <div className="mt-6"><Tabs tabs={[{ id: "entrar", label: "Entrar" }, { id: "crear", label: "Crear cuenta" }]} value={mode} onChange={setMode} /></div>
          <Card className="mt-4 p-5">
            <div className="space-y-3">
              <Field label="Email"><Input type="email" autoComplete="email" placeholder="tu@salon.es" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Contraseña"><Input type="password" autoComplete={mode === "crear" ? "new-password" : "current-password"} placeholder="••••••••" value={pass} onChange={(e) => setPass(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} /></Field>
              {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{msg}</p>}
              {!firebaseConfigured && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">Modo demo: entra directamente para explorar el panel con datos de ejemplo.</p>}
              <Button className="w-full py-2.5" disabled={busy || (firebaseConfigured && (!email || pass.length < 6))} onClick={go}>
                {busy ? "Un momento…" : mode === "crear" ? "Crear cuenta y mi salón" : "Entrar a mi agenda"} <ArrowRight size={16} />
              </Button>
            </div>
          </Card>
          <p className="mt-4 text-center text-xs text-muted">Al continuar aceptas las condiciones del servicio y la política de privacidad.</p>
        </div>
      </section>
    </main>
  );
}
