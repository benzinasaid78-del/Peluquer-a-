"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Scissors, ShieldCheck } from "lucide-react";
import { auth, firebaseConfigured } from "@/lib/firebase";
import { cx } from "@/components/ui";

/** Decorative salon artwork: soft teal waves, scissors, comb and leaves (pure SVG, no image download). */
function LoginArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#e7f4f0_0%,#f7fbfa_34%,#ffffff_58%,#eef7f4_100%)]" />
      {/* top waves */}
      <svg className="absolute inset-x-0 top-0 h-[42dvh] w-full" viewBox="0 0 1440 520" preserveAspectRatio="none">
        <path d="M0 0h1440v150c-180 90-330 210-560 190C650 320 520 190 330 205 190 216 80 280 0 330Z" fill="#cfe8e0" opacity=".75" />
        <path d="M760 0h680v260c-130 95-300 130-455 80C820 286 735 150 760 0Z" fill="#7fb8a9" opacity=".55" />
        <path d="M1040 0h400v330c-150 40-300-30-375-150C1000 76 1010 30 1040 0Z" fill="#2f7d6c" opacity=".82" />
        <path d="M0 250c170-70 330-45 500 45 190 100 390 95 590-5 140-70 250-80 350-45v275H0Z" fill="#ffffff" opacity=".92" />
      </svg>
      {/* scissors, comb and leaves, top right */}
      <svg className="absolute -right-8 top-4 h-64 w-64 rotate-6 sm:right-[6vw] sm:top-8 sm:h-80 sm:w-80 lg:right-[12vw]" viewBox="0 0 320 320" fill="none">
        <g opacity=".95">
          <path d="M92 238C112 180 142 128 188 86" stroke="#2e7d46" strokeWidth="5" strokeLinecap="round" />
          <path d="M112 202c-34 4-58-10-72-38 30-8 58 4 72 38Z" fill="#3f9a55" />
          <path d="M132 164c-34 0-56-16-66-46 31-4 56 12 66 46Z" fill="#57ad68" />
          <path d="M158 126c-30-8-46-30-48-60 30 4 48 26 48 60Z" fill="#2f8f4e" />
          <path d="M188 88c-4-32 8-56 34-72 6 30-6 56-34 72Z" fill="#6fbd7d" />
          <path d="M146 176c24-22 52-28 82-18-14 27-42 38-82 18Z" fill="#48a35e" />
        </g>
        <g transform="rotate(28 218 150)">
          <rect x="178" y="118" width="34" height="168" rx="12" fill="#0b4f43" />
          {Array.from({ length: 15 }).map((_, i) => (
            <rect key={i} x="212" y={128 + i * 10} width="58" height="4.5" rx="2.25" fill="#0b4f43" opacity={i % 2 ? .82 : 1} />
          ))}
        </g>
        <g transform="rotate(24 238 112)" stroke="#9aa7ad" strokeLinecap="round">
          <path d="M196 18 252 150" strokeWidth="7" />
          <path d="M282 24 232 148" strokeWidth="7" />
          <path d="M252 150l22 42M232 148l-8 48" strokeWidth="6" />
          <circle cx="282" cy="214" r="24" strokeWidth="7" fill="none" />
          <circle cx="216" cy="218" r="22" strokeWidth="7" fill="none" />
          <circle cx="242" cy="148" r="6" fill="#6b7a80" stroke="none" />
        </g>
      </svg>
      {/* bottom waves */}
      <svg className="absolute inset-x-0 bottom-0 h-[19dvh] w-full" viewBox="0 0 1440 280" preserveAspectRatio="none">
        <path d="M0 150c180-80 360-95 560-35 210 63 390 45 580-25 110-40 210-45 300-20v210H0Z" fill="#bcdcd2" opacity=".8" />
        <path d="M0 205c220-75 430-80 650-20 230 63 470 35 790-55v150H0Z" fill="#5da08e" opacity=".9" />
        <path d="M0 250c260-55 520-45 780 5 250 48 470 25 660-35v60H0Z" fill="#176b5a" />
      </svg>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);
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

  const inputCls = "h-14 w-full rounded-2xl border border-zinc-300/90 bg-white px-4 text-[17px] text-ink shadow-[inset_0_1px_2px_rgb(0_0_0/.03)] outline-none transition placeholder:text-zinc-400 focus:border-[#0b5d4e] focus:ring-4 focus:ring-teal-700/15";

  return (
    <main className="relative min-h-dvh overflow-x-clip text-ink">
      <LoginArt />
      <div className="anim-rise relative z-10 mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:max-w-[500px] sm:px-8 lg:max-w-[540px]">
        <header className="flex items-center gap-3 pt-1">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0b5d4e] text-white shadow-[0_10px_24px_-10px_rgb(11_93_78/.65)]">
            <Scissors size={27} strokeWidth={2.1} />
          </span>
          <span aria-hidden className="h-11 w-px bg-zinc-400/50" />
          <span className="text-[28px] font-semibold leading-none tracking-tight text-zinc-900">PeluBenzi</span>
        </header>

        <div className="flex flex-1 flex-col justify-center py-5 sm:py-7">
          <Link href="/" className="inline-flex w-fit items-center gap-2 text-[17px] font-semibold text-[#0b5d4e] transition hover:text-[#084a3e]">
            <ArrowLeft size={19} /> Volver
          </Link>

          <h1 className="mt-5 text-[38px] font-bold leading-[1.08] tracking-tight text-zinc-950 sm:text-[44px]">
            {mode === "entrar" ? "Bienvenido de nuevo" : "Crea tu cuenta"}
          </h1>
          <p className="mt-2.5 text-[17px] leading-snug text-zinc-600">
            {mode === "entrar" ? "Entra para ver la agenda de tu salón." : "En un minuto tendrás tu página de reservas."}
          </p>

          <div className="mt-6 grid w-full max-w-[390px] grid-cols-2 rounded-full border border-zinc-300/80 bg-white/85 p-1 shadow-[0_8px_24px_-16px_rgb(0_0_0/.35)] backdrop-blur">
            {([["entrar", "Entrar"], ["crear", "Crear cuenta"]] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => { setMode(id); setMsg(""); }} aria-pressed={mode === id}
                className={cx("h-12 cursor-pointer rounded-full text-[16px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/40",
                  mode === id ? "bg-[#0b5d4e] text-white shadow-[0_8px_18px_-8px_rgb(11_93_78/.8)]" : "text-zinc-700 hover:bg-teal-50 hover:text-[#0b5d4e]")}>
                {label}
              </button>
            ))}
          </div>

          <section className="mt-5 rounded-[26px] border border-white/80 bg-white/95 p-5 shadow-[0_24px_55px_-24px_rgb(8_74_62/.38),0_4px_16px_rgb(0_0_0/.06)] backdrop-blur sm:p-6">
            <div className="space-y-5">
              <label className="block">
                <span className="mb-2 flex items-center gap-2.5 text-[17px] font-semibold text-zinc-900">
                  <Mail size={21} className="text-[#0b5d4e]" /> Email
                </span>
                <input type="email" autoComplete="email" placeholder="tu@salon.es" value={email}
                  onChange={(e) => setEmail(e.target.value)} className={inputCls} />
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-2.5 text-[17px] font-semibold text-zinc-900">
                  <Lock size={20} className="text-[#0b5d4e]" /> Contraseña
                </span>
                <span className="relative block">
                  <input type={showPass ? "text" : "password"} autoComplete={mode === "crear" ? "new-password" : "current-password"}
                    placeholder="••••••••" value={pass} onChange={(e) => setPass(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && go()} className={cx(inputCls, "pr-14")} />
                  <button type="button" onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition hover:bg-teal-50 hover:text-[#0b5d4e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/40">
                    {showPass ? <EyeOff size={22} /> : <Eye size={22} />}
                  </button>
                </span>
              </label>

              {msg && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{msg}</p>}
              {!firebaseConfigured && <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Modo demo: entra directamente para explorar el panel con datos de ejemplo.</p>}

              <button type="button" disabled={busy || (firebaseConfigured && (!email || pass.length < 6))} onClick={go}
                className="flex h-16 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#0b5d4e] text-[18px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(11_93_78/.75)] transition hover:bg-[#084a3e] active:scale-[.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-700/30 disabled:cursor-not-allowed disabled:bg-[#0b5d4e]/75 disabled:text-white/90">
                {busy ? "Un momento…" : mode === "crear" ? "Crear cuenta y mi salón" : "Entrar a mi agenda"}
                <ArrowRight size={21} />
              </button>
            </div>
          </section>

          <div className="mt-6 flex items-center gap-4 px-1" aria-hidden>
            <span className="h-px flex-1 bg-zinc-400/45" />
            <ShieldCheck size={25} className="shrink-0 text-[#0b5d4e]" />
            <span className="h-px flex-1 bg-zinc-400/45" />
          </div>
          <p className="mx-auto mt-3 max-w-[390px] text-center text-[14px] leading-relaxed text-zinc-600">
            Al continuar aceptas las condiciones del servicio y la política de privacidad.
          </p>
        </div>
      </div>
    </main>
  );
}
