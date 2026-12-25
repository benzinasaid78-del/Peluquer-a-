"use client";

import { doc, getDoc, writeBatch } from "firebase/firestore";
import { useState, type FormEvent } from "react";
import { db } from "@/lib/firebase";
import type { Shop } from "@/lib/types";
import { toSlug } from "@/lib/validation";

export function CreateShop({ shopId }: { shopId: string }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const slug = toSlug(name);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (slug.length < 3) return setError("El nombre necesita al menos 3 letras o números.");
    setBusy(true);
    setError("");
    try {
      const slugRef = doc(db(), "slugs", slug);
      if ((await getDoc(slugRef)).exists()) {
        setError("Ese enlace ya está en uso. Añade tu ciudad al nombre.");
        setBusy(false);
        return;
      }
      const shop: Shop = { shopId, name: name.trim(), slug, timezone: "Europe/Madrid", minNoticeMinutes: 60, cancelLimitHours: 12 };
      const batch = writeBatch(db());
      batch.set(slugRef, { shopId });
      batch.set(doc(db(), "shops", shopId), shop);
      await batch.commit();
    } catch {
      setError("No se ha podido crear el negocio. Inténtalo de nuevo.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h1 className="text-xl font-bold">Crea tu negocio</h1>
      <input required maxLength={60} placeholder="Nombre del negocio" value={name} onChange={(e) => setName(e.target.value)} />
      {slug && <p className="text-sm text-stone-600">Tu enlace: /book/{slug}</p>}
      {error && <p className="error">{error}</p>}
      <button className="btn w-full" disabled={busy}>Crear</button>
    </form>
  );
}
