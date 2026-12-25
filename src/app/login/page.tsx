"use client";

import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { auth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [isNew, setIsNew] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const action = isNew ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      await action(auth(), email, password);
      router.replace("/dashboard");
    } catch {
      setMessage(isNew ? "No se ha podido crear la cuenta. Revisa el email (mínimo 6 caracteres de contraseña)." : "Email o contraseña incorrectos.");
      setBusy(false);
    }
  }

  async function reset() {
    if (!email) return setMessage("Escribe tu email primero.");
    await sendPasswordResetEmail(auth(), email).catch(() => {});
    setMessage("Si la cuenta existe, recibirás un correo.");
  }

  return (
    <form onSubmit={submit} className="card">
      <h1 className="text-xl font-bold">{isNew ? "Crear cuenta" : "Entrar"}</h1>
      <input type="email" required placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" required minLength={6} placeholder="Contraseña" autoComplete={isNew ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
      {message && <p className="error">{message}</p>}
      <button className="btn w-full" disabled={busy}>{isNew ? "Crear cuenta" : "Entrar"}</button>
      <button type="button" className="btn-light w-full" onClick={() => setIsNew(!isNew)}>
        {isNew ? "Ya tengo cuenta" : "Crear cuenta nueva"}
      </button>
      {!isNew && <button type="button" className="text-sm underline" onClick={reset}>He olvidado la contraseña</button>}
    </form>
  );
}
