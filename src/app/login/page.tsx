"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Scissors, ShieldCheck } from "lucide-react";
import { auth, firebaseConfigured } from "@/lib/firebase";
import { cx } from "@/components/ui";
import { LOGIN_ART } from "@/lib/login-art";

/** Decorative background: pale teal gradient filling the whole page, a generated
 * salon artwork (scissors, comb, leaves) fading into the top-right corner, and
 * teal waves anchored to the bottom. No flat SVG drawings, no white gaps. */
function LoginArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[linear-gradient(180deg,#e2f2ec_0%,#f4faf8_36%,#ffffff_62%,#e8f4f0_100%)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGIN_ART} alt="" className="absolute right-0 top-0 aspect-square w-[min(48vw,250px)] object-cover [mask-image:linear-gradient(to_left,black_62%,transparent_99%),linear-gradient(to_bottom,black_72%,transparent_99%)] [mask-composite:intersect] [-webkit-mask-composite:source-in] sm:w-[300px] lg:right-[7vw] lg:w-[340px]" />
      {/* bottom waves, anchored to the page bottom */}
      <svg className="absolute inset-x-0 bottom-0 h-[15dvh] min-h-[104px] w-full" viewBox="0 0 1440 280" preserveAspectRatio="none">
        <path d="M0 150c180-80 360-95 560-35 210 63 390 45 580-25 110-40 210-45 300-20v210H0Z" fill="#bcdcd2" opacity=".75" />
        <path d="M0 205c220-75 430-80 650-20 230 63 470 35 790-55v150H0Z" fill="#5da08e" opacity=".85" />
        <path d="M0 252c260-52 520-42 780 6 250 46 470 24 660-34v56H0Z" fill="#176b5a" />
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

  // Paint the page background the design colour and stop the white
  // overscroll bounce, so dragging never reveals a white gap.
  useEffect(() => {
    const html = document.documentElement, body = document.body;
    const prev = { htmlBg: html.style.background, bodyBg: body.style.background, over: body.style.overscrollBehavior };
    html.style.background = "#e2f2ec";
    body.style.background = "#e2f2ec";
    body.style.overscrollBehavior = "none";
    return () => { html.style.background = prev.htmlBg; body.style.background = prev.bodyBg; body.style.overscrollBehavior = prev.over; };
  }, []);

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

  const inputCls = "h-[52px] w-full rounded-2xl border border-zinc-300/90 bg-white px-4 text-[17px] text-ink shadow-[inset_0_1px_2px_rgb(0_0_0/.03)] outline-none transition placeholder:text-zinc-400 focus:border-[#0b5d4e] focus:ring-4 focus:ring-teal-700/15";

  return (
    <main className="relative min-h-dvh overflow-x-clip bg-[#e2f2ec] text-ink">
      <LoginArt />
      <div className="anim-rise relative z-10 mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-6 pb-[max(4.5rem,calc(env(safe-area-inset-bottom)+3.5rem))] pt-[max(1rem,env(safe-area-inset-top))] sm:max-w-[500px] sm:px-8 lg:max-w-[540px]">
        <header className="flex items-center gap-3 pt-1">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0b5d4e] text-white shadow-[0_10px_24px_-10px_rgb(11_93_78/.65)]">
            <Scissors size={24} strokeWidth={2.1} />
          </span>
          <span aria-hidden className="h-9 w-px bg-zinc-400/50" />
          <span className="text-[25px] font-semibold leading-none tracking-tight text-zinc-900">PeluBenzi</span>
        </header>

        <div className="flex flex-1 flex-col justify-center py-4 sm:py-6">
          <Link href="/" className="inline-flex w-fit items-center gap-2 text-[17px] font-semibold text-[#0b5d4e] transition hover:text-[#084a3e]">
            <ArrowLeft size={19} /> Volver
          </Link>

          <h1 className="mt-4 max-w-[68%] text-[33px] font-bold leading-[1.12] tracking-tight text-zinc-950 sm:max-w-none sm:text-[42px]">
            {mode === "entrar" ? "Bienvenido de nuevo" : "Crea tu cuenta"}
          </h1>
          <p className="mt-2 max-w-[92%] text-[16px] sm:max-w-none sm:text-[17px] leading-snug text-zinc-600">
            {mode === "entrar" ? "Entra para ver la agenda de tu salón." : "En un minuto tendrás tu página de reservas."}
          </p>

          <div className="mt-5 grid w-full max-w-[390px] grid-cols-2 rounded-full border border-zinc-300/80 bg-white/85 p-1 shadow-[0_8px_24px_-16px_rgb(0_0_0/.35)] backdrop-blur">
            {([["entrar", "Entrar"], ["crear", "Crear cuenta"]] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => { setMode(id); setMsg(""); }} aria-pressed={mode === id}
                className={cx("h-11 cursor-pointer rounded-full text-[16px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/40",
                  mode === id ? "bg-[#0b5d4e] text-white shadow-[0_8px_18px_-8px_rgb(11_93_78/.8)]" : "text-zinc-700 hover:bg-teal-50 hover:text-[#0b5d4e]")}>
                {label}
              </button>
            ))}
          </div>

          <section className="mt-4 rounded-[26px] border border-white/80 bg-white/95 p-5 shadow-[0_24px_55px_-24px_rgb(8_74_62/.38),0_4px_16px_rgb(0_0_0/.06)] backdrop-blur sm:p-6">
            <div className="space-y-4">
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
                className="flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#0b5d4e] text-[18px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(11_93_78/.75)] transition hover:bg-[#084a3e] active:scale-[.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-700/30 disabled:cursor-not-allowed disabled:bg-[#0b5d4e]/75 disabled:text-white/90">
                {busy ? "Un momento…" : mode === "crear" ? "Crear cuenta y mi salón" : "Entrar a mi agenda"}
                <ArrowRight size={21} />
              </button>
            </div>
          </section>

          <div className="mt-5 flex items-center gap-4 px-1" aria-hidden>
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
