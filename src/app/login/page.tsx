"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { auth, firebaseConfigured } from "@/lib/firebase";
import ConfigNotice from "@/components/ConfigNotice";
export default function LoginPage() {
  const router = useRouter(); const [email, setEmail] = useState(""); const [pass, setPass] = useState(""); const [msg, setMsg] = useState("");
  if (!firebaseConfigured) return <ConfigNotice />;
  async function go(create: boolean) {
    try { if (create) await createUserWithEmailAndPassword(auth(), email, pass); else await signInWithEmailAndPassword(auth(), email, pass); router.push("/dashboard"); }
    catch { setMsg("No se pudo entrar. Revisa email y contraseña."); }
  }
  return (
    <main className="max-w-sm mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">Acceso del dueño</h1>
      <input className="w-full border rounded-xl p-3 mb-3 bg-white" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" className="w-full border rounded-xl p-3 mb-4 bg-white" placeholder="Contraseña" value={pass} onChange={(e) => setPass(e.target.value)} />
      <button onClick={() => go(false)} className="w-full bg-stone-900 text-white py-3 rounded-xl mb-2">Entrar</button>
      <button onClick={() => go(true)} className="w-full border py-3 rounded-xl bg-white">Crear cuenta</button>
      {msg && <p className="mt-4 text-red-600">{msg}</p>}
    </main>
  );
}
